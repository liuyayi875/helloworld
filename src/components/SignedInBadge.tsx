/**
 * 展示当前 Grok Build 登录身份。会话由平台托管，应用内不再提供独立退出登录。
 */
export default function SignedInBadge({ email, name }: { email?: string; name?: string }) {
  const label = email || name;
  if (!label) return null;
  return <span className="hidden text-xs text-stone-400 sm:inline">{label}</span>;
}
