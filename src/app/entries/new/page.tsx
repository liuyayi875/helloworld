import { Suspense } from "react";
import MarkdownEditor from "@/components/MarkdownEditor";
import PageHeader from "@/components/PageHeader";
import SetupNotice from "@/components/SetupNotice";
import { requireUser } from "@/lib/diary";

export default function NewEntryPage() {
  return (
    <Suspense fallback={null}>
      <NewEntryContent />
    </Suspense>
  );
}

async function NewEntryContent() {
  const auth = await requireUser();
  if (!auth.supabase) return <SetupNotice />;
  return (
    <>
      <PageHeader title="写新日志" />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <MarkdownEditor />
      </main>
    </>
  );
}
