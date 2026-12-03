"use client";

import { GoogleButton, useAuth } from "@/components/auth-provider";

/**
 * Hides lesson content until the visitor signs in with Google.
 * Anonymous (name-only) sessions from the showcase don't unlock it — we want
 * a real email for every attendee.
 *
 * Note: this is a client-side gate. It keeps the lesson off-screen for anyone
 * not signed in, but the page's text still ships in the JS bundle, so treat
 * it as a sign-up wall, not as protection for secrets.
 */
export function LoginGate({ children }: { children: React.ReactNode }) {
  const { configured, ready, hasAccount, signInWithGoogle } = useAuth();

  // Without Supabase env vars (local dev), don't lock anything.
  if (!configured) return <>{children}</>;

  if (!ready) {
    return (
      <div className="flex flex-col gap-3 pt-2" aria-busy="true">
        <div className="h-24 animate-pulse rounded-[var(--radius-card)] bg-line/60" />
        <div className="h-24 animate-pulse rounded-[var(--radius-card)] bg-line/60" />
      </div>
    );
  }

  if (hasAccount) return <>{children}</>;

  return (
    <div className="mx-auto mt-4 max-w-[440px] rounded-[var(--radius-card)] border border-line bg-white p-6 text-center shadow-lg sm:p-8">
      <span aria-hidden className="mb-2 block text-4xl">
        🔒
      </span>
      <h2 className="text-[1.3rem] font-extrabold text-navy">Sign in to open the lesson</h2>
      <p className="mt-1.5 text-[0.95rem] text-muted">
        The prompts, files and hands-on steps are for workshop attendees. Sign in with Google to
        continue.
      </p>
      <GoogleButton onClick={signInWithGoogle} className="mt-5" />
    </div>
  );
}
