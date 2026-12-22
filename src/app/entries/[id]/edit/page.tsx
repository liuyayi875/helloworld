import { notFound } from "next/navigation";
import { Suspense } from "react";
import MarkdownEditor from "@/components/MarkdownEditor";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import { requireUser } from "@/lib/diary";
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

export default function EditEntryPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={null}>
      <EditEntryContent params={params} />
    </Suspense>
  );
}

async function EditEntryContent({ params }: { params: Params }) {
  const { id } = await params;
  const result = await loadEntry(id);
  if (!result.configured) return <SetupNotice />;
  const { entry } = result;
  return (
    <>
      <PageHeader title="编辑日志" backHref={`/entries/${entry.id}`} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <MarkdownEditor entry={entry} />
      </main>
    </>
  );
}
