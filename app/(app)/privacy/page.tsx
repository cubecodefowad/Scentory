import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What Scentory stores, where it is stored, how Gemini is used, cookies, and how to delete your account and data.",
  alternates: { canonical: "/privacy" },
};

const UPDATED = "11 December 2026";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="text-[17px] font-semibold tracking-[-0.02em]">{title}</h2>
      <div className="mt-2 space-y-2.5 text-[13.5px] leading-relaxed text-ink-soft">
        {children}
      </div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="max-w-[720px]">
      <p className="label">Legal</p>
      <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
        Privacy Policy
      </h1>
      <p className="mt-2 text-[12px] text-ink-soft">Last updated: {UPDATED}</p>

      <div className="mt-5 rounded-xl border border-line bg-surface-2/50 p-4">
        <p className="text-[12px] font-medium">Starting draft</p>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
          Cube should review this policy, and have a lawyer check it, before launch. It
          describes what the app does today.
        </p>
      </div>

      <Section title="The short version">
        <p>
          Scentory keeps your email, your collection and your reviews. With an account they
          live in Supabase. Without an account they stay in your browser. Your request text
          can go to Google Gemini when the AI features are on. You can delete your account and
          its data from the account page.
        </p>
      </Section>

      <Section title="What we store">
        <ul className="list-disc space-y-1 pl-5">
          <li>Your email address and password (handled by Supabase Auth).</li>
          <li>Your profile name, preferences and city, if you add them.</li>
          <li>Your collection, wishlist, journal and reviews.</li>
          <li>Basic request logs, such as the address and time of an API call.</li>
        </ul>
        <p>We do not store payment details. Scentory takes no payments.</p>
      </Section>

      <Section title="Where it is stored">
        <p>
          With an account, your data is stored in Supabase, our database and sign-in host.
          Access is limited by row-level rules: you can read and change your own rows, and
          anyone can read a review. Without an account, the data is stored in your browser on
          this device only, and never sent to our servers except inside a request you make.
        </p>
      </Section>

      <Section title="Gemini">
        <p>
          When <code className="rounded bg-surface-2 px-1 py-0.5 text-[12px]">GEMINI_API_KEY</code> is
          set, the consultant sends your request text, a short history
          and your preferences to Google Gemini. The review summary sends the reviews for that
          fragrance. Google returns an answer. We do not use these requests to train a model.
          Check Google&apos;s own terms for how it handles API data. Without a key, no request
          leaves the app; a local rule-based answer is used instead.
        </p>
      </Section>

      <Section title="Cookies">
        <p>
          We use cookies only to keep you signed in and to refresh your session. The theme
          choice and, without an account, your data are kept in browser storage, not in a
          cookie. We do not use advertising or tracking cookies.
        </p>
      </Section>

      <Section title="Who else sees data">
        <p>
          Supabase hosts the database and sign-in. Google provides the Gemini API. Our hosting
          provider serves the app. We do not sell your data. We share it only when the law
          requires it.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          We keep your data while your account exists. When you delete the account, its rows
          are removed. Backup copies may remain for a short time. Browser data stays until you
          clear it.
        </p>
      </Section>

      <Section title="Deleting your account and data">
        <p>
          Sign in, open the account page, and choose delete account. This removes your account
          and the rows linked to it, including your reviews. To clear local data, use the app or
          clear the site data in your browser.
        </p>
      </Section>

      <Section title="Your choices">
        <p>
          You can turn personalisation off, edit your profile, and delete any review you wrote.
          You can ask for a copy of your data or for corrections through the contact line
          below.
        </p>
      </Section>

      <Section title="Children">
        <p>Scentory is not for children. Do not create an account if you are under 13.</p>
      </Section>

      <Section title="Contact">
        <p>
          Questions about privacy? Use the contact address in the Scentory repository before
          launch. The support address is a placeholder until cube confirms it.
        </p>
      </Section>

      <p className="mt-8 border-t border-line pt-4 text-[12px] text-ink-soft">
        See also the <Link href="/terms" className="link">Terms of Service</Link>.
      </p>
    </div>
  );
}
