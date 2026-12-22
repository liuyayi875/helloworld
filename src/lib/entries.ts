import { query } from "@/lib/db";
import type { DiaryEntry, DiaryEntryInput } from "@/types/diary";

type EntryRow = {
  id: string;
  owner_sub: string;
  title: string;
  content: string;
  entry_date: string | Date;
  tags: string[] | null;
  mood: string | null;
  created_at: string | Date;
  updated_at: string | Date;
};

/**
 * 将数据库日期规范为 YYYY-MM-DD。
 */
function asDateOnly(value: string | Date): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

/**
 * 将时间戳规范为 ISO 字符串。
 */
function asIso(value: string | Date): string {
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

/**
 * 将数据库行映射为页面使用的日志对象。
 */
function mapEntry(row: EntryRow): DiaryEntry {
  return {
    id: row.id,
    user_id: row.owner_sub,
    title: row.title,
    content: row.content,
    entry_date: asDateOnly(row.entry_date),
    tags: row.tags ?? [],
    mood: row.mood,
    created_at: asIso(row.created_at),
    updated_at: asIso(row.updated_at),
  };
}

const ENTRY_SELECT = `
  id, owner_sub, title, content, entry_date::text as entry_date, tags, mood,
  created_at, updated_at
`;

/**
 * 按日期倒序列出当前主人的日志，支持标题/内容搜索与标签筛选。
 */
export async function listEntries(ownerSub: string, q: string, tag: string): Promise<DiaryEntry[]> {
  const params: unknown[] = [ownerSub];
  const where = ["owner_sub = $1"];

  if (q) {
    params.push(`%${q}%`);
    where.push(`(title ilike $${params.length} or content ilike $${params.length})`);
  }
  if (tag) {
    params.push(tag);
    where.push(`$${params.length} = any(tags)`);
  }

  const rows = await query<EntryRow>(
    `select ${ENTRY_SELECT} from diary_entries where ${where.join(" and ")}
     order by entry_date desc, created_at desc`,
    params,
  );
  return rows.map(mapEntry);
}

/**
 * 汇总当前主人用过的全部标签。
 */
export async function listTags(ownerSub: string): Promise<string[]> {
  const rows = await query<{ tags: string[] | null }>(
    "select tags from diary_entries where owner_sub = $1",
    [ownerSub],
  );
  return Array.from(new Set(rows.flatMap((r) => r.tags ?? []))).sort((a, b) => a.localeCompare(b, "zh-CN"));
}

/**
 * 读取一篇属于当前主人的日志。
 */
export async function getEntry(ownerSub: string, id: string): Promise<DiaryEntry | null> {
  const rows = await query<EntryRow>(
    `select ${ENTRY_SELECT} from diary_entries where owner_sub = $1 and id = $2`,
    [ownerSub, id],
  );
  return rows[0] ? mapEntry(rows[0]) : null;
}

/**
 * 新建一篇日志并返回完整记录。
 */
export async function createEntry(ownerSub: string, input: DiaryEntryInput): Promise<DiaryEntry> {
  const rows = await query<EntryRow>(
    `insert into diary_entries (owner_sub, title, content, entry_date, tags, mood)
     values ($1, $2, $3, $4, $5, $6)
     returning ${ENTRY_SELECT}`,
    [ownerSub, input.title, input.content, input.entry_date, input.tags, input.mood],
  );
  return mapEntry(rows[0]);
}

/**
 * 更新一篇属于当前主人的日志。
 */
export async function updateEntry(
  ownerSub: string,
  id: string,
  input: DiaryEntryInput,
): Promise<DiaryEntry | null> {
  const rows = await query<EntryRow>(
    `update diary_entries
     set title = $3, content = $4, entry_date = $5, tags = $6, mood = $7, updated_at = now()
     where owner_sub = $1 and id = $2
     returning ${ENTRY_SELECT}`,
    [ownerSub, id, input.title, input.content, input.entry_date, input.tags, input.mood],
  );
  return rows[0] ? mapEntry(rows[0]) : null;
}

/**
 * 删除一篇属于当前主人的日志。
 */
export async function deleteEntry(ownerSub: string, id: string): Promise<boolean> {
  const rows = await query<{ id: string }>(
    "delete from diary_entries where owner_sub = $1 and id = $2 returning id",
    [ownerSub, id],
  );
  return rows.length > 0;
}
