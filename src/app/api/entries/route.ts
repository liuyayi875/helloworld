import { NextResponse } from "next/server";
import { createEntry, listEntries } from "@/lib/entries";
import { requireApiOwner } from "@/lib/http";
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
  return NextResponse.json({ entries });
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
    return NextResponse.json({ error: "日志内容不完整" }, { status: 400 });
  }
  const entry = await createEntry(auth.owner.sub, input);
  return NextResponse.json({ entry }, { status: 201 });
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
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) return null;
  const tags = Array.isArray(raw.tags) ? raw.tags.filter((t): t is string => typeof t === "string") : [];
  const mood = typeof raw.mood === "string" && raw.mood ? raw.mood : null;
  return { title, content, entry_date: entryDate, tags, mood };
}
