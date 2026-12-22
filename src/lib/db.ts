import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Pool, type QueryResultRow } from "pg";

type SqlClient = {
  query: <T extends QueryResultRow>(sql: string, params?: unknown[]) => Promise<T[]>;
  exec: (sql: string) => Promise<void>;
};

const globalDb = globalThis as typeof globalThis & {
  __diarySql__?: Promise<SqlClient>;
};

/**
 * 读取托管 Postgres 连接串。发布环境由平台注入 DATABASE_URL。
 */
function databaseUrl(): string {
  return process.env.DATABASE_URL?.trim() ?? "";
}

/**
 * 已发布应用必须连托管库；本地开发才允许回退到文件型 PGlite。
 */
function isPublishedRuntime(): boolean {
  return Boolean(process.env.CURSOR_APP_ID?.trim() || process.env.VERCEL?.trim());
}

/**
 * 创建 pg 连接池客户端。
 */
function createPgClient(url: string): SqlClient {
  const pool = new Pool({ connectionString: url });
  return {
    async query<T extends QueryResultRow>(sql: string, params: unknown[] = []) {
      const result = await pool.query<T>(sql, params);
      return result.rows;
    },
    async exec(sql: string) {
      await pool.query(sql);
    },
  };
}

/**
 * 创建本地持久化 PGlite 客户端，数据写在 .data/pglite。
 */
async function createPgliteClient(): Promise<SqlClient> {
  const dataDir = path.join(process.cwd(), ".data", "pglite");
  await mkdir(dataDir, { recursive: true });
  const db = new PGlite(dataDir);
  await db.waitReady;
  return {
    async query<T extends QueryResultRow>(sql: string, params: unknown[] = []) {
      const result = await db.query<T>(sql, params);
      return result.rows;
    },
    async exec(sql: string) {
      await db.exec(sql);
    },
  };
}

/**
 * 按文件名顺序执行 migrations 目录中的 SQL。
 */
async function applyLocalMigrations(client: SqlClient): Promise<void> {
  const dir = path.join(process.cwd(), "migrations");
  const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith(".sql")).sort();
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const doneRows = await client.query<{ name: string }>("select name from schema_migrations");
  const done = new Set(doneRows.map((r) => r.name));
  for (const file of files) {
    if (done.has(file)) continue;
    await client.exec(await readFile(path.join(dir, file), "utf8"));
    await client.query("insert into schema_migrations (name) values ($1)", [file]);
  }
}

/**
 * 打开数据库：有 DATABASE_URL 时使用托管 Postgres，否则仅在本地使用 PGlite。
 */
async function openClient(): Promise<SqlClient> {
  const url = databaseUrl();
  if (url) return createPgClient(url);
  if (isPublishedRuntime()) {
    throw new Error("已发布应用缺少 DATABASE_URL，无法连接托管数据库");
  }
  const client = await createPgliteClient();
  await applyLocalMigrations(client);
  return client;
}

/**
 * 获取进程内复用的数据库客户端。
 */
export async function getDb(): Promise<SqlClient> {
  if (!globalDb.__diarySql__) {
    globalDb.__diarySql__ = openClient().catch((error) => {
      globalDb.__diarySql__ = undefined;
      throw error;
    });
  }
  return globalDb.__diarySql__;
}

/**
 * 执行参数化查询并返回行列表。
 */
export async function query<T extends QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  return db.query<T>(sql, params);
}
