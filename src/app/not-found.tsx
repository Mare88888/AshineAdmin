import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-premium-accent">404</p>
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Link href="/" className="btn-primary mt-2">
        Back to calendar
      </Link>
    </div>
  );
}
