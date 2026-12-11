import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The terms for using Scentory: accounts, acceptable use, recommendations, catalogue data, reviews and AI features.",
  alternates: { canonical: "/terms" },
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

export default function TermsPage() {
  return (
    <div className="max-w-[720px]">
      <p className="label">Legal</p>
      <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
        Terms of Service
      </h1>
      <p className="mt-2 text-[12px] text-ink-soft">Last updated: {UPDATED}</p>

      <div className="mt-5 rounded-xl border border-line bg-surface-2/50 p-4">
        <p className="text-[12px] font-medium">Starting draft</p>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
          Cube should review these terms, and have a lawyer check them, before launch. This
          page is written to describe what the app does today, not to promise more.
        </p>
      </div>

      <Section title="What Scentory does">
        <p>
          Scentory is a fragrance catalogue with notes, seasons, occasions and a personal
          record of the bottles you own. It can also suggest fragrances and summarise reviews.
          It is a reading and planning tool, not a shop.
        </p>
      </Section>

      <Section title="Your account">
        <p>
          You need an email address and a password, or a sign-in link, to keep your data across
          devices. Keep your password private. You are responsible for activity under your
          account. You must be old enough to agree to these terms in your country.
        </p>
        <p>
          Without an account, everything you add stays in your browser on this device.
        </p>
      </Section>

      <Section title="Acceptable use">
        <p>Do not use Scentory to:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>post reviews that are false, abusive, hateful, or copied from someone else;</li>
          <li>break the law, or the rights of other people;</li>
          <li>attack the service, scrape it in bulk, or get around the rate limits;</li>
          <li>pretend to be someone else.</li>
        </ul>
        <p>
          We can remove a review or close an account that breaks these rules.
        </p>
      </Section>

      <Section title="No medical or safety claims">
        <p>
          Scentory gives no medical, allergy or safety advice. Notes and performance are
          descriptions, not guarantees. Patch test any fragrance, and follow the maker&apos;s
          instructions. If you have a reaction, stop using it and get medical help.
        </p>
      </Section>

      <Section title="Recommendations are suggestions">
        <p>
          Recommendations come from catalogue data, your preferences and, when enabled, an AI
          model. They are suggestions only. They can be wrong or incomplete. Use your own
          judgement before you buy.
        </p>
      </Section>

      <Section title="Prices are estimates, not offers">
        <p>
          Any price shown is an estimate for reading, marked as estimated. It is not an offer,
          a quote or a live shop price. Prices and stock change without notice, and Scentory
          sells nothing.
        </p>
      </Section>

      <Section title="Catalogue data and credit">
        <p>
          Notes, accords, seasons and house details come from the 10ML Fragrance Index, with
          credit on the site. That data belongs to its owners. Scentory adds no catalogue
          ratings or shop prices.
        </p>
      </Section>

      <Section title="Reviews belong to their authors">
        <p>
          A review belongs to the person who wrote it. By posting one, you give Scentory
          permission to show it in the app, publicly, next to that fragrance. You keep the
          copyright. Reviews are public: anyone can read them. Do not put private information
          in a review.
        </p>
      </Section>

      <Section title="AI features and Gemini">
        <p>
          When you use the consultant or the review summary, your request text and the reviews
          for that fragrance may be sent to Google Gemini to produce an answer. Answers are
          marked as chosen by Gemini. Without a key, or when the model fails, a local rule-based
          answer is used and marked as local mode. Do not send sensitive personal information
          in a request.
        </p>
      </Section>

      <Section title="What we store, and where">
        <p>
          We store your email address, your profile, your collection, wishlist, journal and
          reviews. With an account, this is stored in Supabase, our database host. Without an
          account, it is stored in your browser only. Cookies are used to keep you signed in.
        </p>
      </Section>

      <Section title="Deleting your account">
        <p>
          You can delete your account from the account page. This removes your account and the
          rows linked to it, including your reviews. Local data can be cleared in the app or by
          clearing your browser storage. Some backup copies may remain for a short time.
        </p>
      </Section>

      <Section title="Changes">
        <p>
          We may update these terms. A new version will show a new date on this page. If you
          keep using Scentory after a change, you accept the new terms.
        </p>
      </Section>

      <Section title="Contact">
        <p>
          Questions about these terms? Use the contact address in the Scentory repository
          before launch. The support address is a placeholder until cube confirms it.
        </p>
      </Section>

      <p className="mt-8 border-t border-line pt-4 text-[12px] text-ink-soft">
        See also the <Link href="/privacy" className="link">Privacy Policy</Link>.
      </p>
    </div>
  );
}
