import { NextResponse } from "next/server";
import { requireIdentity, type VerifiedIdentity } from "../../cursor/identity";
import type { DiaryOwner } from "@/lib/owner";

/**
 * 从 API 请求解析日记主人。失败时返回对应的 401/403 响应。
 */
export async function requireApiOwner(
  request: Request,
): Promise<{ owner: DiaryOwner } | { response: NextResponse }> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return { response: NextResponse.json({ error: "未登录" }, { status: identity.status }) };
  }
  if (!isPerson(identity)) {
    return { response: NextResponse.json({ error: "无权访问" }, { status: 403 }) };
  }
  return {
    owner: { sub: identity.sub, email: identity.email, name: identity.name },
  };
}

/**
 * 仅个人身份可以读写私人日志。
 */
function isPerson(identity: VerifiedIdentity): identity is Extract<VerifiedIdentity, { kind: "person" }> {
  return identity.kind === "person";
}

/**
 * 校验 UUID，避免把非法 id 传给数据库。
 */
export function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
