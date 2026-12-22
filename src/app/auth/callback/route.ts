import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** 处理邮箱确认 / 密码重置等回调中的 code，交换为会话后跳转。 */
export async function GET(request: NextRequest) {
  // 部署在 Vercel 等反向代理后时，优先使用转发的域名
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  const origin =
    process.env.NODE_ENV === "production" && forwardedHost
      ? forwardedProto + "://" + forwardedHost
      : request.nextUrl.origin;
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next");
  const next =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//") && !nextParam.startsWith("/\\")
      ? nextParam
      : "/";

  if (code) {
    const supabase = await createClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(origin + next);
    }
  }

  return NextResponse.redirect(origin + "/login");
}
