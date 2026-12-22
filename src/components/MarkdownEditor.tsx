"use client";

import { useCallback, useRef, useState, type ClipboardEvent, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { MOODS, type DiaryEntry, type DiaryEntryInput } from "@/types/diary";

const BUCKET = "diary-images";
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/avif",
  "image/heic",
  "image/heif",
]);

function todayLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseTags(input: string): string[] {
  return Array.from(
    new Set(
      input
        .split(/[,，\s]+/)
        .map((t) => t.trim().replace(/^#/, ""))
        .filter(Boolean),
    ),
  );
}

function safeFileName(name: string): string {
  const cleaned = name
    .replace(/[^\w.\-]+/g, "_") // 去掉空格、中文、斜杠等
    .replace(/\.{2,}/g, ".") // 去掉 ".."
    .replace(/^[._]+/, "") // 去掉开头的点/下划线
    .slice(-80);
  return cleaned || "image";
}

interface Props {
  /** 传入则为编辑模式 */
  entry?: DiaryEntry;
}

export default function MarkdownEditor({ entry }: Props) {
  const router = useRouter();
  const isEdit = Boolean(entry);

  const [title, setTitle] = useState(entry?.title ?? "");
  const [entryDate, setEntryDate] = useState(entry?.entry_date ?? todayLocal());
  const [tagsInput, setTagsInput] = useState((entry?.tags ?? []).join(", "));
  const [mood, setMood] = useState(entry?.mood ?? "");
  const [content, setContent] = useState(entry?.content ?? "");
  const [showPreview, setShowPreview] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const insertAtCursor = useCallback((text: string) => {
    const el = textareaRef.current;
    setContent((prev) => {
      if (!el) return prev + (prev.endsWith("\n") || prev === "" ? "" : "\n") + text + "\n";
      const start = el.selectionStart ?? prev.length;
      const end = el.selectionEnd ?? prev.length;
      const before = prev.slice(0, start);
      const after = prev.slice(end);
      const prefix = before && !before.endsWith("\n") ? "\n" : "";
      const next = before + prefix + text + "\n" + after;
      requestAnimationFrame(() => {
        const pos = (before + prefix + text + "\n").length;
        el.focus();
        el.setSelectionRange(pos, pos);
      });
      return next;
    });
  }, []);

  const uploadImages = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      const images = files.filter((f) => f.type.startsWith("image/"));
      if (images.length === 0) {
        setError("只能上传图片文件");
        return;
      }
      setError(null);
      setUploading(true);
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) {
          router.replace("/login");
          return;
        }
        const problems: string[] = [];
        for (const file of images) {
          const label = file.name || "图片";
          if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
            problems.push("「" + label + "」不是支持的图片格式（支持 JPG / PNG / GIF / WebP / AVIF / HEIC）");
            continue;
          }
          if (file.size > MAX_IMAGE_BYTES) {
            problems.push("「" + label + "」超过 10MB，已跳过");
            continue;
          }
          const subtype = file.type.split("/")[1] || "png";
          const ext = file.name.includes(".") ? "" : "." + (subtype === "jpeg" ? "jpg" : subtype);
          const path = user.id + "/" + Date.now() + "-" + safeFileName(file.name) + ext;
          const { error: uploadError } = await supabase.storage
            .from(BUCKET)
            .upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
          if (uploadError) {
            problems.push("「" + label + "」上传失败：" + uploadError.message);
            continue;
          }
          insertAtCursor("![图片](/api/images?path=" + encodeURIComponent(path) + ")");
        }
        if (problems.length > 0) setError(problems.join("；"));
      } catch (err) {
        setError(err instanceof Error ? err.message : "图片上传失败");
      } finally {
        setUploading(false);
      }
    },
    [insertAtCursor, router],
  );

  function handlePaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(e.clipboardData?.files ?? []);
    if (files.some((f) => f.type.startsWith("image/"))) {
      e.preventDefault();
      void uploadImages(files);
    }
  }

  function handleDrop(e: DragEvent<HTMLTextAreaElement>) {
    const files = Array.from(e.dataTransfer?.files ?? []);
    if (files.length > 0) {
      e.preventDefault();
      void uploadImages(files);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("请填写标题");
      return;
    }
    if (entryDate && !/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) {
      setError("日期格式不正确");
      return;
    }
    setSaving(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login");
        return;
      }

      const payload: DiaryEntryInput = {
        title: title.trim(),
        content,
        entry_date: entryDate || todayLocal(),
        tags: parseTags(tagsInput),
        mood: mood || null,
      };

      if (isEdit && entry) {
        const { data: updated, error: updateError } = await supabase
          .from("entries")
          .update(payload)
          .eq("id", entry.id)
          .select("id");
        if (updateError) throw new Error(updateError.message);
        if (!updated || updated.length === 0) throw new Error("没有找到这篇日志，可能已被删除");
        router.push(`/entries/${entry.id}`);
      } else {
        const { data, error: insertError } = await supabase
          .from("entries")
          .insert({ ...payload, user_id: user.id })
          .select("id")
          .single();
        if (insertError) throw new Error(insertError.message);
        router.push(`/entries/${data.id}`);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? "保存失败：" + err.message : "保存失败");
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100";

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="标题"
        maxLength={200}
        className="w-full border-b border-stone-200 bg-transparent pb-2 text-2xl font-semibold text-stone-800 outline-none placeholder:text-stone-300 focus:border-rose-300"
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm text-stone-600">
          日期
          <input
            type="date"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            className={`mt-1 ${inputCls}`}
          />
        </label>
        <label className="block text-sm text-stone-600">
          心情
          <select value={mood} onChange={(e) => setMood(e.target.value)} className={`mt-1 ${inputCls}`}>
            <option value="">不选择</option>
            {MOODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
            {mood && !(MOODS as readonly string[]).includes(mood) && <option value={mood}>{mood}</option>}
          </select>
        </label>
        <label className="block text-sm text-stone-600">
          标签（用逗号或空格分隔）
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="旅行, 日常"
            className={`mt-1 ${inputCls}`}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100 disabled:opacity-50"
        >
          {uploading ? "上传中…" : "🖼 插入图片"}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void uploadImages(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm text-stone-600 hover:bg-stone-100"
        >
          {showPreview ? "返回编辑" : "预览"}
        </button>
        <span className="text-xs text-stone-400">支持 Markdown；可直接粘贴或拖入图片</span>
      </div>

      <div className={`grid gap-4 ${showPreview ? "lg:grid-cols-2" : ""}`}>
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onPaste={handlePaste}
          onDrop={handleDrop}
          placeholder="写下今天的故事…（支持 Markdown）"
          rows={20}
          className="min-h-[420px] w-full resize-y rounded-xl border border-stone-300 bg-white p-4 font-mono text-sm leading-7 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100"
        />
        {showPreview && (
          <div className="min-h-[420px] rounded-xl border border-stone-200 bg-white p-4">
            {content.trim() ? (
              <MarkdownRenderer content={content} />
            ) : (
              <p className="text-sm text-stone-400">暂无内容</p>
            )}
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg border border-stone-300 px-4 py-2 text-sm text-stone-600 hover:bg-stone-100"
        >
          取消
        </button>
        <button
          type="submit"
          disabled={saving || uploading}
          className="rounded-lg bg-rose-500 px-5 py-2 text-sm font-medium text-white hover:bg-rose-600 disabled:opacity-50"
        >
          {saving ? "保存中…" : isEdit ? "保存修改" : "保存日志"}
        </button>
      </div>
    </form>
  );
}
