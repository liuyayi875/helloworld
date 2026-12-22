import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import DeleteEntryButton from "@/components/DeleteEntryButton";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import PageHeader from "@/components/PageHeader";
import UnauthorizedNotice from "@/components/UnauthorizedNotice";
import { formatDate } from "@/lib/diary";
import { getEntry } from "@/lib/entries";
import { isUuid } from "@/lib/http";
import { getOwner } from "@/lib/owner";
import type { DiaryEntry } from "@/types/diary";

type Params = Promise<{ id: string }>;

async function loadEntry(id: string) {
  const owner = await getOwner();
  if (!owner) return { authorized: false as const };
  if (!isUuid(id)) notFound();
  const entry = await getEntry(owner.sub, id);
  if (!entry) notFound();
  return { authorized: true as const, entry };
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
  if (!result.authorized) return <UnauthorizedNotice />;
  const { entry } = result;
  return <EntryArticle entry={entry} />;
}

function EntryArticle({ entry }: { entry: DiaryEntry }) {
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
