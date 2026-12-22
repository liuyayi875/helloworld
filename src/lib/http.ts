import { NextResponse } from "next/server";
import { requireIdentity, type VerifiedIdentity } from "../../cursor/identity";
import { dataOwnerKey, type DiaryOwner } from "@/lib/owner";

/** 依赖当前登录身份的接口禁止被共享缓存。 */
export const PRIVATE_JSON_HEADERS = { "Cache-Control": "private, no-store" } as const;

/**
 * 返回带私有缓存头的 JSON 响应。
 */
export function privateJson(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: PRIVATE_JSON_HEADERS });
}

/**
 * 从 API 请求解析日记主人。失败时返回对应的 401/403 响应。
 */
export async function requireApiOwner(
  request: Request,
): Promise<{ owner: DiaryOwner } | { response: NextResponse }> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return { response: privateJson({ error: "未登录" }, identity.status) };
  }
  if (!isPerson(identity)) {
    return { response: privateJson({ error: "无权访问" }, 403) };
  }
  return {
    owner: {
      sub: dataOwnerKey(identity),
      email: identity.email,
      name: identity.name,
      stage: identity.stage,
    },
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
