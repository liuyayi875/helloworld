export default function SetupNotice() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-amber-900">尚未配置 Supabase</h1>
        <p className="mt-3 text-sm leading-6 text-amber-800">
          请在项目根目录复制 <code className="rounded bg-amber-100 px-1">.env.local.example</code> 为{" "}
          <code className="rounded bg-amber-100 px-1">.env.local</code>，填入以下两个变量后重启开发服务器：
        </p>
        <pre className="mt-4 overflow-x-auto rounded-lg bg-white p-4 text-xs text-stone-700">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的 anon / publishable key`}
        </pre>
        <p className="mt-4 text-sm text-amber-800">
          如果部署在 Vercel，请在 Project Settings → Environment Variables 中添加同样的变量并重新部署。详见 README.md。
        </p>
      </div>
    </main>
  );
}
