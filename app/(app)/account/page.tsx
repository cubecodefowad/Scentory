import Link from "next/link";
import { SignOutButton } from "@/components/SignOutButton";
import { supabaseConfigured } from "@/lib/supabase/config";
import { getServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Account — Scentory" };

type Counts = {
  collection: number;
  wishlist: number;
  journal: number;
  ratings: number;
};

async function countsFor(userId: string): Promise<Counts> {
  const supabase = await getServerSupabase();
  if (!supabase) return { collection: 0, wishlist: 0, journal: 0, ratings: 0 };
  const tables = ["collection_items", "wishlist_items", "journal_entries", "fragrance_ratings"];
  const results = await Promise.all(
    tables.map((table) =>
      supabase.from(table).select("*", { count: "exact", head: true }).eq("user_id", userId),
    ),
  );
  return {
    collection: results[0].count ?? 0,
    wishlist: results[1].count ?? 0,
    journal: results[2].count ?? 0,
    ratings: results[3].count ?? 0,
  };
}

export default async function AccountPage() {
  if (!supabaseConfigured) {
    return (
      <div className="space-y-6">
        <header>
          <p className="label">Account</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            Local mode
          </h1>
        </header>
        <div className="panel max-w-[560px] p-6">
          <p className="text-[13px] leading-relaxed text-ink-soft">
            Accounts need the Supabase values. Add{" "}
            <code className="rounded bg-surface-2 px-1 py-0.5 text-[12px]">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            and{" "}
            <code className="rounded bg-surface-2 px-1 py-0.5 text-[12px]">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            to the environment, then restart. Everything already works on this device.
          </p>
          <Link href="/" className="btn btn-outline btn-sm mt-4">
            Back to the app
          </Link>
        </div>
      </div>
    );
  }

  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = (await supabase!.auth.getUser()) ?? { data: { user: null } };

  if (!user) {
    return (
      <div className="space-y-6">
        <header>
          <p className="label">Account</p>
          <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            Not signed in
          </h1>
          <p className="mt-2 max-w-[58ch] text-[14px] leading-relaxed text-ink-soft">
            Sign in to sync your data. Local mode still works without an account.
          </p>
        </header>
        <div className="flex gap-2">
          <Link href="/sign-in" className="btn btn-primary btn-sm">
            Sign in
          </Link>
          <Link href="/sign-up" className="btn btn-outline btn-sm">
            Create an account
          </Link>
        </div>
      </div>
    );
  }

  const counts = await countsFor(user.id);

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="label">Account</p>
          <h1 className="mt-1.5 break-words text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
            {user.email}
          </h1>
          <p className="mt-2 text-[13px] text-ink-soft">
            Signed in. Your data is stored in your Supabase project.
          </p>
        </div>
        <SignOutButton />
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(
          [
            ["Bottles", counts.collection],
            ["Wishlist", counts.wishlist],
            ["Journal", counts.journal],
            ["Ratings", counts.ratings],
          ] as const
        ).map(([label, count]) => (
          <div key={label} className="panel p-5">
            <p className="label">{label}</p>
            <p className="num mt-2 text-[26px] leading-none">{count}</p>
            <p className="mt-1 text-[11px] text-ink-soft">synced records</p>
          </div>
        ))}
      </section>

      <p className="text-[12px] text-ink-soft">
        Change preferences and records in the{" "}
        <Link href="/profile" className="link">
          profile
        </Link>{" "}
        or the{" "}
        <Link href="/collection" className="link">
          collection
        </Link>
        . They sync while you are signed in.
      </p>
    </div>
  );
}
