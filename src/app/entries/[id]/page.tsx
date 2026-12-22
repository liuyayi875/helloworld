import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import DeleteEntryButton from "@/components/DeleteEntryButton";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import { formatDate, requireUser } from "@/lib/diary";
import type { DiaryEntry } from "@/types/diary";

type Params = Promise<{ id: string }>;

async function loadEntry(id: string) {
  const auth = await requireUser();
  if (!auth.supabase) return { configured: false as const };
  // 非法 id 直接当作不存在，避免数据库 uuid 解析报错
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const { data, error } = await auth.supabase.from("entries").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("读取日志失败：" + error.message + "（请确认已在 Supabase 执行 supabase/schema.sql）");
  if (!data) notFound();
  return { configured: true as const, entry: data as DiaryEntry };
}

export default function EntryPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={null}>
      <EntryContent params={params} />
    </Suspense>
  );
}

async function EntryContent({ params }: { params: Params }) {
  const { id } = await params;
  const result = await loadEntry(id);
  if (!result.configured) return <SetupNotice />;
  const { entry } = result;

  return (
    <>
      <PageHeader
        title="日志详情"
        actions={
          <>
            <Link
              href={`/entries/${entry.id}/edit`}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100"
            >
              编辑
            </Link>
            <DeleteEntryButton id={entry.id} />
          </>
        }
      />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <article className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-sm text-stone-400">
            <time dateTime={entry.entry_date}>{formatDate(entry.entry_date)}</time>
            {entry.mood && <span>{entry.mood}</span>}
          </div>
          <h1 className="mt-2 text-2xl font-semibold text-stone-800 sm:text-3xl">{entry.title}</h1>
          {entry.tags?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {entry.tags.map((t) => (
                <Link
                  key={t}
                  href={`/?tag=${encodeURIComponent(t)}`}
                  className="rounded-full bg-rose-50 px-2 py-0.5 text-xs text-rose-600 hover:bg-rose-100"
                >
                  #{t}
                </Link>
              ))}
            </div>
          )}
          <div className="mt-6">
            <MarkdownRenderer content={entry.content} />
          </div>
        </article>
      </main>
    </>
  );
}
