import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";

/** Magic-link and email-confirmation callback: exchange the code for a session. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/account";
  if (!code) return NextResponse.redirect(new URL("/sign-in?error=missing_code", url.origin));

  const supabase = await getServerSupabase();
  if (!supabase) return NextResponse.redirect(new URL("/sign-in", url.origin));

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/sign-in?error=link_expired", url.origin));
  return NextResponse.redirect(new URL(next, url.origin));
}
