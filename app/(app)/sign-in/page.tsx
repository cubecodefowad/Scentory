import { AuthPanel } from "@/components/AuthPanel";

export const metadata = { title: "Sign in — Scentory" };

export default function SignInPage() {
  return (
    <div className="space-y-7">
      <header>
        <p className="label">Account</p>
        <h1 className="mt-1.5 text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
          Sign in
        </h1>
        <p className="mt-2 max-w-[58ch] text-[14px] leading-relaxed text-ink-soft">
          Your preferences, bottles, wishlist and journal follow you to another device. Without
          an account everything stays on this device.
        </p>
      </header>
      <AuthPanel mode="sign-in" />
    </div>
  );
}
