import Link from "next/link";
import { BRAND_NAME } from "@/lib/constants";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#030305] px-4 text-zinc-100">
      <div className="max-w-md text-center">
        <p className="text-sm uppercase tracking-wide text-violet-400">404</p>
        <h1 className="mt-2 text-2xl font-semibold">Page not found</h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-500">
          That route does not exist on {BRAND_NAME}. Head back to verified launches and
          keep trading.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-lg bg-violet-500 px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-400"
        >
          Back to trade
        </Link>
      </div>
    </main>
  );
}
