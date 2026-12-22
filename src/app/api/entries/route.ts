import { createEntry, listEntries } from "@/lib/entries";
import { privateJson, requireApiOwner } from "@/lib/http";
import type { DiaryEntryInput } from "@/types/diary";

/**
 * GET /api/entries?q=&tag=
 * 列出当前主人的日志。
 */
export async function GET(request: Request) {
  const auth = await requireApiOwner(request);
  if ("response" in auth) return auth.response;

  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const tag = (url.searchParams.get("tag") ?? "").trim();
  const entries = await listEntries(auth.owner.sub, q, tag);
  return privateJson({ entries });
}

/**
 * POST /api/entries
 * 新建一篇日志。
 */
export async function POST(request: Request) {
  const auth = await requireApiOwner(request);
  if ("response" in auth) return auth.response;

  const input = parseEntryInput(await request.json().catch(() => null));
  if (!input) {
    return privateJson({ error: "日志内容不完整" }, 400);
  }
  const entry = await createEntry(auth.owner.sub, input);
  return privateJson({ entry }, 201);
}

/**
 * 校验并规范化提交的日志字段。
 */
function parseEntryInput(body: unknown): DiaryEntryInput | null {
  if (!body || typeof body !== "object") return null;
  const raw = body as Record<string, unknown>;
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const content = typeof raw.content === "string" ? raw.content : "";
  const entryDate = typeof raw.entry_date === "string" ? raw.entry_date : "";
  if (!title || title.length > 200 || content.length > 200_000 || !/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) {
    return null;
  }
  const tags = Array.isArray(raw.tags)
    ? raw.tags.filter((t): t is string => typeof t === "string").slice(0, 20)
    : [];
  const mood = typeof raw.mood === "string" && raw.mood ? raw.mood.slice(0, 40) : null;
  return { title, content, entry_date: entryDate, tags, mood };
}
