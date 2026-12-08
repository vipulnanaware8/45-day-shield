"use client";

import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/plan", label: "Pay-First Plan" },
  { href: "/forecast", label: "Cash Forecast" },
  { href: "/letters", label: "Letters" },
  { href: "/report", label: "43B(h) Report" },
  { href: "/import", label: "Import" },
  { href: "/settings", label: "Settings" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md font-bold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
        >
          <ShieldCheck
            aria-hidden="true"
            className="h-6 w-6 text-emerald-700 dark:text-emerald-400"
          />
          45-Day Shield
        </Link>
        <nav aria-label="Main" className="w-full overflow-x-auto sm:w-auto">
          <ul className="flex gap-1 text-sm">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`block whitespace-nowrap rounded-md px-3 py-2 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                      active
                        ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
                        : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
