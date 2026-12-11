import Link from "next/link";
import { ArrowRight, Compass, Library, Search, Sparkles } from "lucide-react";

export const metadata = { title: "Page not found" };

const LINKS = [
  {
    href: "/discover",
    label: "Discover",
    body: "Browse all fragrances in the catalogue.",
    icon: Compass,
  },
  {
    href: "/consultant",
    label: "Consultant",
    body: "Describe what you want and get suggestions.",
    icon: Sparkles,
  },
  {
    href: "/collection",
    label: "Collection",
    body: "See the bottles you own.",
    icon: Library,
  },
];

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[720px] flex-col px-6 py-8">
      <Link href="/" className="text-[19px] font-semibold tracking-[-0.02em]">
        Scentory
      </Link>

      <div className="flex flex-1 flex-col justify-center py-10">
        <p className="label">Error 404</p>
        <h1 className="mt-1.5 text-[32px] font-semibold leading-[1.15] tracking-[-0.025em]">
          This page is not here
        </h1>
        <p className="mt-2 max-w-[52ch] text-[14px] leading-relaxed text-ink-soft">
          The link may be old, or the address has a typo. Search the catalogue, or start from
          one of these pages.
        </p>

        <form action="/discover" method="get" className="mt-6 max-w-[440px]">
          <label htmlFor="not-found-search" className="sr-only">
            Search the catalogue
          </label>
          <div className="relative">
            <Search
              size={16}
              strokeWidth={1.6}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft"
            />
            <input
              id="not-found-search"
              name="q"
              className="input h-11 pl-10 pr-24 text-[14px]"
              placeholder="Search a name, house or note…"
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm absolute right-1.5 top-1/2 h-8 -translate-y-1/2"
            >
              Search
            </button>
          </div>
        </form>

        <ul className="mt-8 space-y-1.5 border-t border-line pt-5">
          {LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-2"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-ink-soft">
                    <Icon size={15} strokeWidth={1.7} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-medium">{link.label}</span>
                    <span className="block text-[12px] text-ink-soft">{link.body}</span>
                  </span>
                  <ArrowRight
                    size={14}
                    strokeWidth={1.7}
                    className="ml-auto mt-1 shrink-0 text-ink-soft"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line pt-4 text-[12px] text-ink-soft">
        <span>© 2026 Scentory</span>
        <Link href="/terms" className="link">
          Terms
        </Link>
        <Link href="/privacy" className="link">
          Privacy
        </Link>
        <span className="ml-auto">Data: 10ML Fragrance Index</span>
      </div>
    </div>
  );
}
