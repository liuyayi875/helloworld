/**
 * 未通过 Grok Build 身份校验时的提示。已发布的私密应用会先经过平台登录。
 */
export default function UnauthorizedNotice() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-amber-900">需要登录后查看</h1>
        <p className="mt-3 text-sm leading-6 text-amber-800">
          这是仅主人可见的私人日志。请使用有权限的 Grok Build 账号打开本应用。
        </p>
      </div>
    </main>
  );
}
