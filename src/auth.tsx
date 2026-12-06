/**
 * Auth context. Keeps the signed-in user + JWT in memory and localStorage.
 * Flow: signup (captain) or join (invited teammate) → (email code) → verifyOtp → signed in. Login returns 403 for
 * unverified accounts; the Login page then sends the user to /verify-email.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import api, { ApiError, TOKEN_KEY } from "./api/client";
import type { JoinRequest, LoginRequest, SignupRequest, User } from "./api/types";

interface AuthState {
  user: User | null;
  login: (body: LoginRequest) => Promise<void>;
  /** Creates the account and triggers the verification email. Does not sign in. */
  signup: (body: SignupRequest) => Promise<void>;
  /** Invited teammate creates their login and gets a verification email. Does not sign in. */
  join: (body: JoinRequest) => Promise<void>;
  verifyOtp: (email: string, code: string) => Promise<void>;
  resendOtp: (email: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (email: string, code: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);
const STORAGE_KEY = "cc_user";

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw && localStorage.getItem(TOKEN_KEY) ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readStoredUser);

  const persist = (u: User | null, token?: string) => {
    setUser(u);
    try {
      if (u) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
        if (token) localStorage.setItem(TOKEN_KEY, token);
      } else {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(TOKEN_KEY);
      }
    } catch { /* storage unavailable */ }
  };

  // Refresh the stored user on load; drop the session if the token expired.
  useEffect(() => {
    if (!user) return;
    api.auth.me()
      .then((u) => persist(u))
      .catch((err) => { if (err instanceof ApiError && err.status === 401) persist(null); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value: AuthState = {
    user,
    login: async (body) => { const r = await api.auth.login(body); persist(r.user, r.token); },
    signup: async (body) => { await api.auth.signup(body); },
    join: async (body) => { await api.auth.join(body); },
    verifyOtp: async (email, code) => { const r = await api.auth.verifyOtp(email, code); persist(r.user, r.token); },
    resendOtp: async (email) => { await api.auth.resendOtp(email); },
    forgotPassword: async (email) => { await api.auth.forgotPassword(email); },
    resetPassword: async (email, code, password) => {
      const r = await api.auth.resetPassword(email, code, password); persist(r.user, r.token);
    },
    logout: async () => {
      try { await api.auth.logout(); } finally { persist(null); }
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
