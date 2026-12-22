/** 格式化日志日期为中文阅读格式。 */
export function formatDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  const week = ["日", "一", "二", "三", "四", "五", "六"][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y}年${m}月${d}日 星期${week}`;
}

/** 从 Markdown 中提取纯文本摘要。链接 URL 允许一层括号，避免 alert(1) 这类地址留下残片。 */
export function excerpt(markdown: string, max = 120): string {
  const text = markdown
    .replace(/!\[[^\]]*\]\((?:[^()]|\([^)]*\))*\)/g, "")
    .replace(/\[([^\]]*)\]\((?:[^()]|\([^)]*\))*\)/g, "$1")
    .replace(/[#>*_`~\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? text.slice(0, max) + "…" : text;
}

/** 去掉搜索词两端空白，供 SQL ilike 使用。 */
export function normalizeSearch(q: string): string {
  return q.trim();
}
