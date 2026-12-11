"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  Compass,
  House,
  Layers,
  Library,
  Moon,
  NotebookPen,
  PieChart,
  SlidersHorizontal,
  Sparkles,
  Sun,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CATALOGUE_META } from "@/lib/catalogue";
import { useScentory } from "@/lib/store";
import { cn } from "@/lib/ui";

type NavItem = { href: string; label: string; icon: LucideIcon };

const MAIN: NavItem[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/consultant", label: "Consultant", icon: Sparkles },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/collection", label: "Collection", icon: Library },
];

const TOOLKIT: NavItem[] = [
  { href: "/wishlist", label: "Wishlist", icon: Bookmark },
  { href: "/journal", label: "Journal", icon: NotebookPen },
  { href: "/compare", label: "Compare", icon: SlidersHorizontal },
  { href: "/layering", label: "Layering", icon: Layers },
  { href: "/insights", label: "Insights", icon: PieChart },
];

const TABS: NavItem[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/consultant", label: "Consultant", icon: Sparkles },
  { href: "/collection", label: "Collection", icon: Library },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Wordmark({ small }: { small?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-baseline" aria-label="Scentory home">
      <span
        className={cn(
          "font-semibold tracking-[-0.02em] text-ink",
          small ? "text-[17px]" : "text-[19px]",
        )}
      >
        Scentory
      </span>
    </Link>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useScentory();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="btn btn-ghost h-8 w-8 px-0"
      aria-label={theme === "dark" ? "Switch to light appearance" : "Switch to dark appearance"}
      title={theme === "dark" ? "Light appearance" : "Dark appearance"}
    >
      {theme === "dark" ? (
        <Sun size={16} strokeWidth={1.7} />
      ) : (
        <Moon size={16} strokeWidth={1.7} />
      )}
    </button>
  );
}

function RailLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[14px] transition-colors duration-150",
        active
          ? "bg-accent-wash font-medium text-accent"
          : "text-ink-soft hover:bg-surface-2 hover:text-ink",
      )}
    >
      <Icon size={17} strokeWidth={active ? 1.9 : 1.6} />
      {item.label}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile, collection, ready } = useScentory();
  const initial = profile.name.trim().charAt(0).toUpperCase();

  return (
    <div className="relative flex min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2 focus:text-[13px]"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh w-[240px] shrink-0 border-r border-line lg:block">
        <div className="flex h-full flex-col px-4 py-6">
          <div className="px-2.5">
            <Wordmark />
          </div>

          <nav className="mt-7 space-y-6" aria-label="Main">
            <div className="space-y-0.5">
              {MAIN.map((item) => (
                <RailLink key={item.href} item={item} active={isActive(pathname, item.href)} />
              ))}
            </div>
            <div>
              <p className="mb-1.5 px-2.5 text-[12px] text-ink-soft">Your shelf</p>
              <div className="space-y-0.5">
                {TOOLKIT.map((item) => (
                  <RailLink key={item.href} item={item} active={isActive(pathname, item.href)} />
                ))}
              </div>
            </div>
          </nav>

          <div className="mt-auto space-y-3 pt-8">
            <Link
              href="/profile#data"
              className="block px-2.5 text-[12px] leading-snug text-ink-soft transition-colors hover:text-ink"
            >
              10ML catalogue · {CATALOGUE_META.count ?? 0} fragrances
            </Link>

            <div className="flex items-center justify-between gap-2">
              <Link
                href="/profile"
                className="flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-surface-2"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[12px] font-medium text-ink-soft">
                  {ready && initial ? initial : <UserRound size={14} strokeWidth={1.7} />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] text-ink">
                    {profile.name || "Your profile"}
                  </span>
                  <span className="block truncate text-[12px] text-ink-soft">
                    {collection.length > 0
                      ? `${collection.length} bottle${collection.length === 1 ? "" : "s"}`
                      : "No bottles"}
                  </span>
                </span>
              </Link>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-paper/90 px-5 backdrop-blur-md lg:hidden">
          <Wordmark small />
          <div className="flex items-center gap-1">
            <Link href="/profile" className="btn btn-ghost h-8 w-8 px-0" aria-label="Profile">
              <UserRound size={17} strokeWidth={1.7} />
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main
          id="main"
          className="mx-auto w-full max-w-[1080px] flex-1 px-5 pb-28 pt-8 sm:px-8 lg:px-12 lg:pb-20 lg:pt-12"
        >
          {children}
        </main>

        {/* Bottom padding keeps the footer clear of the fixed tab bar on a phone. */}
        <footer className="mx-auto w-full max-w-[1080px] px-5 pb-24 sm:px-8 lg:px-12 lg:pb-6">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-4 text-[11.5px] text-ink-soft">
            <span>© 2026 Scentory</span>
            <Link href="/terms" className="link">
              Terms
            </Link>
            <Link href="/privacy" className="link">
              Privacy
            </Link>
            <span className="sm:ml-auto">Data: 10ML Fragrance Index</span>
          </div>
        </footer>

        <nav
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
          aria-label="Primary"
        >
          <div className="mx-auto flex max-w-md items-stretch justify-between px-2">
            {TABS.map((tab) => {
              const active = isActive(pathname, tab.href);
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-1 flex-col items-center gap-1 py-2 text-[10px] transition-colors duration-150",
                    active ? "text-accent" : "text-ink-soft",
                  )}
                >
                  <Icon size={21} strokeWidth={active ? 2 : 1.7} />
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
