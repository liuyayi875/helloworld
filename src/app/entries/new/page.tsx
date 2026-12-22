import { Suspense } from "react";
import MarkdownEditor from "@/components/MarkdownEditor";
import PageHeader from "@/components/PageHeader";
import UnauthorizedNotice from "@/components/UnauthorizedNotice";
import { getOwner } from "@/lib/owner";

export default function NewEntryPage() {
  return (
    <Suspense fallback={null}>
      <NewEntryContent />
    </Suspense>
  );
}

async function NewEntryContent() {
  const owner = await getOwner();
  if (!owner) return <UnauthorizedNotice />;
  return (
    <>
      <PageHeader title="写新日志" />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <MarkdownEditor />
      </main>
    </>
  );
}
