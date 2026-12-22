import { notFound } from "next/navigation";
import { Suspense } from "react";
import MarkdownEditor from "@/components/MarkdownEditor";
import PageHeader from "@/components/PageHeader";
import UnauthorizedNotice from "@/components/UnauthorizedNotice";
import { getEntry } from "@/lib/entries";
import { isUuid } from "@/lib/http";
import { getOwner } from "@/lib/owner";

type Params = Promise<{ id: string }>;

async function loadEntry(id: string) {
  const owner = await getOwner();
  if (!owner) return { authorized: false as const };
  if (!isUuid(id)) notFound();
  const entry = await getEntry(owner.sub, id);
  if (!entry) notFound();
  return { authorized: true as const, entry };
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
  if (!result.authorized) return <UnauthorizedNotice />;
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
