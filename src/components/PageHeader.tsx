import Link from "next/link";
import type { ReactNode } from "react";

export default function PageHeader({
  title,
  backHref = "/",
  actions,
}: {
  title: string;
  backHref?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 border-b border-stone-200 bg-stone-50/80 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href={backHref} className="text-sm text-stone-500 hover:text-stone-800">
            ← 返回
          </Link>
          <span className="text-base font-semibold text-stone-800">{title}</span>
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
