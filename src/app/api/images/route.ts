import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const BUCKET = "diary-images";
const SIGNED_URL_TTL = 60 * 60; // 1 小时

/**
 * GET /api/images?path=<user_id>/<file>
 * 校验登录用户后，为私有桶中的图片生成 1 小时有效的签名 URL 并重定向。
 * Markdown 中保存的是本接口地址，因此图片链接不会过期，且始终保持私有。
 */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase 未配置" }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const path = request.nextUrl.searchParams.get("path") ?? "";
  if (
    !path ||
    !path.startsWith(`${user.id}/`) ||
    path.includes("..") ||
    path.includes("\\") ||
    path.includes("//") ||
    /[\u0000-\u001f]/.test(path)
  ) {
    return NextResponse.json({ error: "无权访问该图片" }, { status: 403 });
  }

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: "图片不存在" }, { status: 404 });
  }

  const response = NextResponse.redirect(data.signedUrl, 302);
  // 不缓存重定向：退出登录后浏览器不能再凭缓存拿到签名链接
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
