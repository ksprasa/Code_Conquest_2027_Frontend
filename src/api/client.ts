/**
 * API client — the ONE place the frontend talks to the backend.
 *
 * Every function below maps 1:1 to a route in docs/BACKEND_HOOKS.md.
 * With VITE_USE_MOCKS=true (the default), each function returns mock data from
 * src/mock/data.ts. Auth has its own switch, VITE_MOCK_AUTH, because it is already
 * implemented in the Rust backend (backend/src/handlers.rs). To wire up the rest:
 *   1. Implement the matching route in backend/src/server.rs + handlers.rs.
 *   2. Set VITE_USE_MOCKS=false in frontend/.env.
 * No page component needs to change.
 */
import type {
  Announcement, JoinRequest, LeaderboardEntry, LoginRequest, Match, Language, MessageResponse,
  SignupRequest, Submission, Team, TeammateInput, User,
} from "./types";
import {
  mockAnnouncements, mockLeaderboard, mockMatches, mockSubmissions, mockTeam, mockUser,
} from "../mock/data";

const BASE_URL = import.meta.env.VITE_API_URL ?? "";
const USE_MOCKS = (import.meta.env.VITE_USE_MOCKS ?? "true") !== "false";
/** Auth is implemented in the Rust backend, so it can go live while everything else is mocked. */
const MOCK_AUTH = (import.meta.env.VITE_MOCK_AUTH ?? String(USE_MOCKS)) !== "false";

/**
 * Submissions and the leaderboard are live in the Rust backend, so they default to the real
 * API regardless of VITE_USE_MOCKS. Set VITE_MOCK_SUBMISSIONS=true to develop without a backend.
 */
const MOCK_SUBMISSIONS = import.meta.env.VITE_MOCK_SUBMISSIONS === "true";

export const TOKEN_KEY = "cc_token";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  let token: string | null = null;
  try { token = localStorage.getItem(TOKEN_KEY); } catch { /* storage unavailable */ }
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${BASE_URL}/api${path}`, { ...init, headers });
  if (!res.ok) {
    // Backend errors are { ok: false, error: "..." }; fall back to raw text.
    const text = await res.text();
    let message = text || res.statusText;
    try { message = (JSON.parse(text) as { error?: string }).error ?? message; } catch { /* not JSON */ }
    throw new ApiError(res.status, message);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

/** Simulates network latency for mock responses so loading states are visible. */
function mock<T>(value: T, ms = 250): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(structuredClone(value)), ms));
}

// ---------- Auth ----------
type AuthResponse = { user: User; token: string };
const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

export const auth = {
  login: (body: LoginRequest) =>
    MOCK_AUTH ? mock<AuthResponse>({ user: mockUser, token: "mock-token" })
      : request<AuthResponse>("/auth/login", post(body)),
  /** Creates an unverified account; the backend emails a 6-digit code. */
  signup: (body: SignupRequest) =>
    MOCK_AUTH ? mock<MessageResponse>({ ok: true, message: "mock: use any code" })
      : request<MessageResponse>("/auth/signup", post(body)),
  /** Invited teammate creates their own (unverified) login; the backend emails a code. */
  join: (body: JoinRequest) =>
    MOCK_AUTH ? mock<MessageResponse>({ ok: true, message: "mock: use any code" })
      : request<MessageResponse>("/auth/join", post(body)),
  /** Verifies the emailed code and signs the user in. */
  verifyOtp: (email: string, code: string) =>
    MOCK_AUTH ? mock<AuthResponse>({ user: { ...mockUser, email }, token: "mock-token" })
      : request<AuthResponse>("/auth/otp/verify", post({ email, code })),
  resendOtp: (email: string) =>
    MOCK_AUTH ? mock<MessageResponse>({ ok: true, message: "mock" })
      : request<MessageResponse>("/auth/otp/send", post({ email })),
  /** Mails a reset code to any registered account (same reply whether or not it exists). */
  forgotPassword: (email: string) =>
    MOCK_AUTH ? mock<MessageResponse>({ ok: true, message: "mock" })
      : request<MessageResponse>("/auth/password/forgot", post({ email })),
  /** Emailed code + new password; signs the user in. */
  resetPassword: (email: string, code: string, password: string) =>
    MOCK_AUTH ? mock<AuthResponse>({ user: { ...mockUser, email }, token: "mock-token" })
      : request<AuthResponse>("/auth/password/reset", post({ email, code, password })),
  logout: () => (MOCK_AUTH ? mock(undefined) : request<void>("/auth/logout", { method: "POST" })),
  me: () => (MOCK_AUTH ? mock(mockUser) : request<User>("/auth/me")),
};

// ---------- Users ----------
export const users = {
  updateProfile: (body: Partial<User>) =>
    USE_MOCKS ? mock({ ...mockUser, ...body })
      : request<User>("/users/me", { method: "PATCH", body: JSON.stringify(body) }),
};

// ---------- Teams ----------
// Teams are created at signup, so "my team" is live whenever auth is.
export const teams = {
  get: (id: string) => (USE_MOCKS ? mock(mockTeam) : request<Team>(`/teams/${id}`)),
  mine: () => (MOCK_AUTH ? mock(mockTeam) : request<Team>("/teams/me")),
  /** Adds a teammate to your team and emails them an invite. Returns the updated team. */
  invite: (body: TeammateInput) =>
    MOCK_AUTH ? mock<Team>({ ...mockTeam, members: [...mockTeam.members.slice(0, 2), { ...body, role: "member", invited: true }] })
      : request<Team>("/teams/me/members", post(body)),
  /** A teammate (not the captain) leaves their team. */
  leave: () => (MOCK_AUTH ? mock(undefined) : request<void>("/teams/me/membership", { method: "DELETE" })),
  /** Removes a teammate (not the captain). Returns the updated team. */
  remove: (email: string) =>
    MOCK_AUTH ? mock<Team>({ ...mockTeam, members: mockTeam.members.filter((m) => m.email !== email) })
      : request<Team>(`/teams/me/members/${encodeURIComponent(email)}`, { method: "DELETE" }),
};

// ---------- Submissions ----------
export const submissions = {
  list: () => (MOCK_SUBMISSIONS ? mock(mockSubmissions) : request<Submission[]>("/submissions")),
  upload: (file: File, language: Language, notes: string) => {
    if (MOCK_SUBMISSIONS) {
      return mock<Submission>({
        id: `s${Date.now()}`, teamId: "t1", fileName: file.name, language, notes,
        status: "queued", uploadedAt: new Date().toISOString(), isActive: false,
      }, 600);
    }
    const form = new FormData();
    form.append("file", file);
    form.append("language", language);
    form.append("notes", notes);
    return request<Submission>("/submissions", { method: "POST", body: form });
  },
  setActive: (id: string) =>
    MOCK_SUBMISSIONS ? mock(undefined) : request<void>(`/submissions/${id}/activate`, { method: "POST" }),
};

// ---------- Matches ----------
export const matches = {
  list: () => (USE_MOCKS ? mock(mockMatches) : request<Match[]>("/matches")),
  get: (id: string) =>
    USE_MOCKS ? mock(mockMatches.find((m) => m.id === id) ?? mockMatches[2])
      : request<Match>(`/matches/${id}`),
  /** Replay file (turn-by-turn game log). Format is TBD; see docs/BACKEND_HOOKS.md. */
  replay: (id: string) =>
    USE_MOCKS ? mock(null) : request<unknown>(`/matches/${id}/replay`),
};

// ---------- Leaderboard & announcements ----------
export const leaderboard = {
  get: () => (MOCK_SUBMISSIONS ? mock(mockLeaderboard) : request<LeaderboardEntry[]>("/leaderboard")),
};

/** Public switches, e.g. whether bot uploads are open yet. */
export const status = {
  get: () => (MOCK_SUBMISSIONS ? mock({ submissionsOpen: true }) : request<{ submissionsOpen: boolean }>("/status")),
};

export const announcements = {
  list: () => (USE_MOCKS ? mock(mockAnnouncements) : request<Announcement[]>("/announcements")),
};

export const api = { auth, users, teams, submissions, matches, leaderboard, announcements, status };
export default api;
