"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteEntryButton({ id }: { id: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    if (!window.confirm("确定要删除这篇日志吗？删除后无法恢复。")) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/entries/${id}`, { method: "DELETE" });
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(body.error || "删除失败");
    } catch (err) {
      setLoading(false);
      window.alert("删除失败：" + (err instanceof Error ? err.message : "未知错误"));
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={loading}
      className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50 disabled:opacity-50"
    >
      {loading ? "删除中…" : "删除"}
    </button>
  );
}
