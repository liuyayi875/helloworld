import { headers } from "next/headers";
import { connection } from "next/server";
import { getIdentity, type PersonIdentity } from "../../cursor/identity";

/** 当前日记主人：Grok Build 签名身份中的个人访客。 */
export type DiaryOwner = {
  sub: string;
  email: string;
  name: string;
};

/**
 * 将已验证的个人身份映射为日记主人。API Key 不能当作日记主人。
 */
function toOwner(identity: PersonIdentity): DiaryOwner {
  return {
    sub: identity.sub,
    email: identity.email,
    name: identity.name,
  };
}

/**
 * 从当前请求读取已登录主人。未登录或非个人身份时返回 null。
 */
export async function getOwner(): Promise<DiaryOwner | null> {
  // 身份助手在本地会读取当前时间，需等到真实请求后再解析。
  await connection();
  const identity = await getIdentity({ headers: await headers() });
  if (!identity.verified || identity.kind !== "person") return null;
  return toOwner(identity);
}

/**
 * 要求当前请求属于已登录的日记主人；否则抛出错误，由页面或接口处理。
 */
export async function requireOwner(): Promise<DiaryOwner> {
  const owner = await getOwner();
  if (!owner) {
    throw new Error("未登录或无权访问该日志");
  }
  return owner;
}
