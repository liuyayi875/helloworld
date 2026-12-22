import Link from "next/link";
import { Suspense } from "react";
import SignedInBadge from "@/components/SignedInBadge";
import UnauthorizedNotice from "@/components/UnauthorizedNotice";
import { excerpt, formatDate, normalizeSearch } from "@/lib/diary";
import { listEntries, listTags } from "@/lib/entries";
import { getOwner } from "@/lib/owner";
import type { DiaryEntry } from "@/types/diary";

type SearchParams = Promise<{ q?: string | string[]; tag?: string | string[] }>;

function first(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function Header({ email, name }: { email?: string; name?: string }) {
  return (
    <header className="sticky top-0 z-10 border-b border-stone-200 bg-stone-50/80 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-semibold text-stone-800">
          📔 我的日志
        </Link>
        <div className="flex items-center gap-2">
          <SignedInBadge email={email} name={name} />
          <Link
            href="/entries/new"
            className="rounded-lg bg-rose-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-600"
          >
            写新日志
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function HomePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-stone-400">加载中…</div>
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}

async function HomeContent({ searchParams }: { searchParams: SearchParams }) {
  // 1. 读取当前登录主人
  const owner = await getOwner();
  if (!owner) return <UnauthorizedNotice />;

  // 2. 解析搜索与标签筛选
  const sp = await searchParams;
  const q = normalizeSearch(first(sp.q));
  const tag = first(sp.tag).trim();

  // 3. 查询日志与标签
  const [entries, allTags] = await Promise.all([
    listEntries(owner.sub, q, tag),
    listTags(owner.sub),
  ]);

  return (
    <>
      <Header email={owner.email} name={owner.name} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <SearchForm q={q} tag={tag} />
        <TagFilters q={q} tag={tag} allTags={allTags} />
        <EntryList entries={entries} q={q} tag={tag} />
      </main>
    </>
  );
}

function SearchForm({ q, tag }: { q: string; tag: string }) {
  return (
    <form method="get" className="flex gap-2">
      <input
        type="search"
        name="q"
        defaultValue={q}
        placeholder="搜索标题或内容…"
        className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
      />
      {tag && <input type="hidden" name="tag" value={tag} />}
      <button
        type="submit"
        className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm text-stone-600 hover:bg-stone-100"
      >
        搜索
      </button>
    </form>
  );
}

function TagFilters({ q, tag, allTags }: { q: string; tag: string; allTags: string[] }) {
  if (allTags.length === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <Link
        href={q ? `/?q=${encodeURIComponent(q)}` : "/"}
        className={`rounded-full px-3 py-1 text-xs ${
          !tag ? "bg-stone-800 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"
        }`}
      >
        全部
      </Link>
      {allTags.map((t) => {
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        if (t !== tag) params.set("tag", t);
        const href = params.size ? `/?${params.toString()}` : "/";
        return (
          <Link
            key={t}
            href={href}
            className={`rounded-full px-3 py-1 text-xs ${
              t === tag ? "bg-rose-500 text-white" : "bg-white text-stone-600 ring-1 ring-stone-200"
            }`}
          >
            #{t}
          </Link>
        );
      })}
    </div>
  );
}

function EntryList({ entries, q, tag }: { entries: DiaryEntry[]; q: string; tag: string }) {
  if (entries.length === 0) {
    return (
      <div className="mt-16 text-center text-stone-400">
        {q || tag ? (
          <p>没有找到符合条件的日志。</p>
        ) : (
          <>
            <p>还没有日志，写下第一篇吧。</p>
            <Link
              href="/entries/new"
              className="mt-4 inline-block rounded-lg bg-rose-500 px-4 py-2 text-sm text-white hover:bg-rose-600"
            >
              写新日志
            </Link>
          </>
        )}
      </div>
    );
  }

  return (
    <ol className="mt-6 space-y-4">
      {entries.map((entry) => (
        <li key={entry.id}>
          <Link
            href={`/entries/${entry.id}`}
            className="block rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-rose-200 hover:shadow"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400">
              <time dateTime={entry.entry_date}>{formatDate(entry.entry_date)}</time>
              {entry.mood && <span>{entry.mood}</span>}
            </div>
            <h2 className="mt-1 text-lg font-semibold text-stone-800">{entry.title}</h2>
            {entry.content && (
              <p className="mt-2 line-clamp-3 text-sm leading-6 text-stone-500">{excerpt(entry.content)}</p>
            )}
            {entry.tags?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {entry.tags.map((t) => (
                  <span key={t} className="rounded-full bg-rose-50 px-2 py-0.5 text-xs text-rose-600">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </Link>
        </li>
      ))}
    </ol>
  );
}
