import { NextResponse } from "next/server";
import { deleteEntry, getEntry, updateEntry } from "@/lib/entries";
import { isUuid, requireApiOwner } from "@/lib/http";
import type { DiaryEntryInput } from "@/types/diary";

type RouteContext = { params: Promise<{ id: string }> };

/**
 * GET /api/entries/:id
 */
export async function GET(request: Request, context: RouteContext) {
  const auth = await requireApiOwner(request);
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "没有找到这篇日志" }, { status: 404 });
  const entry = await getEntry(auth.owner.sub, id);
  if (!entry) return NextResponse.json({ error: "没有找到这篇日志" }, { status: 404 });
  return NextResponse.json({ entry });
}

/**
 * PUT /api/entries/:id
 */
export async function PUT(request: Request, context: RouteContext) {
  const auth = await requireApiOwner(request);
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "没有找到这篇日志" }, { status: 404 });

  const input = parseEntryInput(await request.json().catch(() => null));
  if (!input) return NextResponse.json({ error: "日志内容不完整" }, { status: 400 });

  const entry = await updateEntry(auth.owner.sub, id, input);
  if (!entry) return NextResponse.json({ error: "没有找到这篇日志，可能已被删除" }, { status: 404 });
  return NextResponse.json({ entry });
}

/**
 * DELETE /api/entries/:id
 */
export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireApiOwner(request);
  if ("response" in auth) return auth.response;
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "没有找到这篇日志" }, { status: 404 });
  const deleted = await deleteEntry(auth.owner.sub, id);
  if (!deleted) return NextResponse.json({ error: "没有找到这篇日志，可能已被删除" }, { status: 404 });
  return NextResponse.json({ ok: true });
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
