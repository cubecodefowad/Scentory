"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/config";

const ERRORS: Record<string, string> = {
  invalid_credentials: "That email and password do not match.",
  "invalid login credentials": "That email and password do not match.",
  email_not_confirmed: "Confirm your email first, or ask for a magic link.",
  "email not confirmed": "Confirm your email first, or ask for a magic link.",
  user_already_exists: "An account with this email already exists. Sign in instead.",
  "user already registered": "An account with this email already exists. Sign in instead.",
  over_email_send_rate_limit: "Too many emails. Wait a minute and try again.",
  rate_limit: "Too many emails. Wait a minute and try again.",
  "rate limit": "Too many emails. Wait a minute and try again.",
  missing_code: "That link is incomplete. Ask for a new one.",
  link_expired: "That link expired. Ask for a new one.",
};

/** Supabase sends a code for known errors and only a message for some. Try both. */
function friendly(error: { message: string; code?: string }): string {
  const haystack = `${error.code ?? ""} ${error.message}`.toLowerCase();
  const key = Object.keys(ERRORS).find((entry) => haystack.includes(entry));
  return key ? ERRORS[key] : error.message;
}

export function AuthPanel({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!supabaseConfigured) {
    return (
      <div className="panel p-6">
        <p className="label">Local mode</p>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
          Accounts need the Supabase values. Add{" "}
          <code className="rounded bg-surface-2 px-1 py-0.5 text-[12px]">
            NEXT_PUBLIC_SUPABASE_URL
          </code>{" "}
          and{" "}
          <code className="rounded bg-surface-2 px-1 py-0.5 text-[12px]">
            NEXT_PUBLIC_SUPABASE_ANON_KEY
          </code>{" "}
          to the environment, then restart the app. Until then everything stays on this device.
        </p>
        <Link href="/" className="btn btn-outline btn-sm mt-4">
          Back to the app
        </Link>
      </div>
    );
  }

  async function run(action: "password" | "magic") {
    const supabase = getSupabase();
    if (!supabase) return;
    if (!email.includes("@")) {
      setError("Enter your email address.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);

    if (action === "magic") {
      const { error: linkError } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/account` },
      });
      setBusy(false);
      if (linkError) setError(friendly(linkError));
      else setMessage("Check your email for the sign-in link.");
      return;
    }

    if (password.length < 6) {
      setError("Use at least 6 characters for the password.");
      setBusy(false);
      return;
    }

    if (mode === "sign-up") {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/account` },
      });
      setBusy(false);
      if (signUpError) {
        setError(friendly(signUpError));
        return;
      }
      if (data.session) {
        router.push("/account");
        router.refresh();
      } else {
        setMessage("Check your email to confirm the account.");
      }
      return;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (signInError) {
      setError(friendly(signInError));
      return;
    }
    router.push("/account");
    router.refresh();
  }

  return (
    <div className="panel max-w-[460px] p-6">
      <div className="space-y-4">
        <div>
          <label className="label mb-2 block" htmlFor="auth-email">
            Email
          </label>
          <input
            id="auth-email"
            className="input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </div>
        <div>
          <label className="label mb-2 block" htmlFor="auth-password">
            Password
          </label>
          <input
            id="auth-password"
            className="input"
            type="password"
            autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 6 characters"
          />
        </div>

        {error ? (
          <p className="rounded-lg bg-surface-2 px-3 py-2 text-[12px] text-[var(--negative)]">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="rounded-lg bg-surface-2 px-3 py-2 text-[12px] text-ink-soft">{message}</p>
        ) : null}

        <button
          type="button"
          className="btn btn-primary w-full"
          disabled={busy}
          onClick={() => run("password")}
        >
          {busy ? "Working…" : mode === "sign-up" ? "Create account" : "Sign in"}
        </button>
        <button
          type="button"
          className="btn btn-outline w-full"
          disabled={busy}
          onClick={() => run("magic")}
        >
          Email me a sign-in link
        </button>

        {mode === "sign-up" ? (
          <p className="text-center text-[11px] leading-relaxed text-ink-soft">
            By creating an account you agree to the{" "}
            <Link href="/terms" className="link">
              Terms of Service
            </link>{" "}
            and the{" "}
            <Link href="/privacy" className="link">
              Privacy Policy
            </Link>
            .
          </p>
        ) : null}

        <p className="text-center text-[12px] text-ink-soft">
          {mode === "sign-up" ? (
            <>
              Already have an account?{" "}
              <Link href="/sign-in" className="link">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New here?{" "}
              <Link href="/sign-up" className="link">
                Create an account
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
