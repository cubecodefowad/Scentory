import { AuthPanel } from "@/components/AuthPanel";

export const metadata = {
  title: "Create an account",
  description: "Create a Scentory account to keep your collection, journal and reviews across devices.",
  alternates: { canonical: "/sign-up" },
};

export default function SignUpPage() {
  return (
    <div className="space-y-7">
      <header>
        <p className="label">Account</p>
        <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
          Create an account
        </h1>
        <p className="mt-2 max-w-[58ch] text-[14px] leading-relaxed text-ink-soft">
          An email and a password are enough. You can also sign in with a link sent to your
          email.
        </p>
      </header>
      <AuthPanel mode="sign-up" />
    </div>
  );
}
