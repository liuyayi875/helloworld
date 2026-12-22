import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-lg text-stone-600">没有找到这篇日志，可能已被删除。</p>
      <Link href="/" className="mt-4 rounded-lg bg-rose-500 px-4 py-2 text-sm text-white hover:bg-rose-600">
        回到首页
      </Link>
    </main>
  );
}
