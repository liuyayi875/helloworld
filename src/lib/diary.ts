import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** 获取服务端客户端与当前登录用户；未登录跳转 /login。未配置时 supabase 为 null。 */
export async function requireUser(): Promise<
  | { supabase: null; user: null }
  | { supabase: SupabaseClient; user: { id: string; email?: string } }
> {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, user: null };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user: { id: user.id, email: user.email } };
}

export function formatDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  const week = ["日", "一", "二", "三", "四", "五", "六"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y}年${m}月${d}日 星期${week}`;
}

/** 从 Markdown 中提取纯文本摘要 */
export function excerpt(markdown: string, max = 120): string {
  const text = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? text.slice(0, max) + "…" : text;
}

/** 转义 PostgREST ilike / or 过滤中的特殊字符 */
export function escapeSearch(q: string): string {
  return q.replace(/[\\%_,()"']/g, " ").trim();
}
