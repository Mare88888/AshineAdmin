"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { logout } from "@/lib/api";
import { BanIcon, CalendarIcon, GearIcon, HistoryIcon, ListIcon, LogoutIcon, MenuIcon, TodayIcon } from "./Icons";

const NAV = [
  { href: "/", label: "Today", icon: TodayIcon },
  { href: "/calendar", label: "Calendar", icon: CalendarIcon },
  { href: "/appointments", label: "Appointments", icon: ListIcon },
  { href: "/history", label: "History", icon: HistoryIcon },
  { href: "/blocked", label: "Blocked time", icon: BanIcon },
  { href: "/settings", label: "Settings", icon: GearIcon },
] as const;

const PHONE_NAV = NAV.slice(0, 3);

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await logout();
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-1" aria-label="Admin">
      {NAV.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-3 rounded-sharp px-3 py-2.5 text-sm font-medium transition-colors duration-ui ${
              active
                ? "bg-premium-accent-muted text-premium-accent-light"
                : "text-text-secondary hover:bg-premium-zinc hover:text-text-primary"
            }`}
          >
            <Icon className="h-5 w-5 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-full">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border-default bg-premium-charcoal lg:flex">
        <Link href="/" className="flex items-center gap-3 border-b border-border-default px-4 py-4">
          <Image src="/logo.webp" alt="A-Shine" width={40} height={40} className="h-10 w-10 rounded-sharp object-contain" />
          <div>
            <div className="text-sm font-semibold tracking-tight">A-Shine</div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-text-muted">Admin</div>
          </div>
        </Link>
        <div className="flex flex-1 flex-col p-3">{nav}</div>
        <div className="border-t border-border-default p-3">
          <button type="button" className="btn-ghost w-full justify-start px-3" onClick={handleLogout} disabled={signingOut}>
            <LogoutIcon />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-border-default bg-premium-charcoal px-4 py-3 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo.webp" alt="A-Shine" width={32} height={32} className="h-8 w-8 rounded-sharp object-contain" />
            <span className="text-sm font-semibold">Admin</span>
          </Link>
          <button type="button" className="btn-ghost px-2" onClick={() => setMobileOpen((open) => !open)} aria-label="Open menu">
            <MenuIcon />
          </button>
        </header>
        {mobileOpen && (
          <div className="border-b border-border-default bg-premium-charcoal p-3 lg:hidden">
            {nav}
            <button type="button" className="btn-ghost mt-2 w-full justify-start px-3" onClick={handleLogout} disabled={signingOut}>
              <LogoutIcon />
              Sign out
            </button>
          </div>
        )}
        <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">{children}</main>
        <nav
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-border-default bg-premium-charcoal px-2 pt-1 lg:hidden"
          style={{ paddingBottom: "max(0.4rem, env(safe-area-inset-bottom))" }}
          aria-label="Primary"
        >
          {PHONE_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
                  active ? "text-premium-accent-light" : "text-text-muted"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
