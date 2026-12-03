"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

type AuthContextValue = {
  configured: boolean;
  /** False until the stored session has been checked on first load. */
  ready: boolean;
  user: User | null;
  /** Signed in with Google (has an email). Anonymous name-only sessions don't count. */
  hasAccount: boolean;
  displayName: string | undefined;
  /** Returns true if signed in; otherwise opens the sign-in modal and returns false. */
  requireAuth: () => boolean;
  openSignIn: () => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const supabase = getSupabase();

  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authState, setAuthState] = useState<"idle" | "sending" | "error">("idle");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (!supabase) {
      setReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      setUser(session?.user ?? null);
      if (session?.user) setAuthOpen(false);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  const openSignIn = useCallback(() => setAuthOpen(true), []);

  const requireAuth = useCallback(() => {
    if (!user) {
      setAuthOpen(true);
      return false;
    }
    return true;
  }, [user]);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, [supabase]);

  // Google OAuth: redirects to Google, then back to the same page signed in.
  // No email is sent, so there's no SMTP rate limit, and Supabase stores the
  // verified Google email on the user (exported from /admin).
  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return;
    setAuthState("sending");
    setAuthError("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.href.split("#")[0] },
    });
    if (error) {
      setAuthState("error");
      setAuthError(error.message);
    }
  }, [supabase]);

  const hasAccount = Boolean(user && !user.is_anonymous && user.email);

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ??
    (user?.user_metadata?.name as string | undefined) ??
    user?.email?.split("@")[0];

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      ready,
      user,
      hasAccount,
      displayName,
      requireAuth,
      openSignIn,
      signInWithGoogle,
      signOut,
    }),
    [ready, user, hasAccount, displayName, requireAuth, openSignIn, signInWithGoogle, signOut],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}

      {/* Sign-in modal — available from anywhere (top nav, showcase) */}
      {authOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-navy/40 p-4 backdrop-blur-sm"
          onClick={() => setAuthOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <div className="w-full max-w-[400px] rounded-[var(--radius-card)] bg-white p-6 shadow-lg">
              <h2 className="text-[1.3rem] font-extrabold text-navy">Sign in to join</h2>
              <p className="mt-1.5 text-[0.95rem] text-muted">
                Unlock the lesson, add your project, upvote and react.
              </p>
              <GoogleButton
                onClick={signInWithGoogle}
                busy={authState === "sending"}
                className="mt-5"
              />
              {authState === "error" && (
                <p className="mt-2 text-[0.85rem] font-semibold text-warn-ink">{authError}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function GoogleButton({
  onClick,
  busy,
  className = "",
}: {
  onClick: () => void;
  busy?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={`flex w-full items-center justify-center gap-3 rounded-full border border-line bg-white py-3 font-bold text-navy shadow-[0_6px_16px_rgba(14,40,89,0.12)] transition-transform hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60 ${className}`}
    >
      <svg aria-hidden width="20" height="20" viewBox="0 0 48 48">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.5z" />
      </svg>
      {busy ? "Opening Google…" : "Continue with Google"}
    </button>
  );
}
