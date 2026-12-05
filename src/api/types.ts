// Shared data shapes used by the frontend.
// Keep these in sync with backend/src/types (or generate them from an OpenAPI spec later).

export type Id = string;

export interface User {
  id: Id;
  username: string;
  email: string;
  displayName: string;
  teamId?: Id;
  createdAt: string; // ISO date
}

export interface TeamMember {
  name: string;
  email: string;
  role: "captain" | "member";
  /** Teammates only: whether their invite email has been sent. */
  invited?: boolean;
  /** Teammates only: whether they've created and verified their own login. */
  joined?: boolean;
}

export interface Team {
  id: Id;
  name: string;
  members: TeamMember[];
  elo: number;
  /** null until ranked matches have been played. */
  rank: number | null;
  wins: number;
  losses: number;
  activeSubmissionId?: Id;
  createdAt: string;
}

export type Language = "Python" | "C++";

export type SubmissionStatus = "queued" | "compiling" | "ready" | "failed";

export interface Submission {
  id: Id;
  teamId: Id;
  fileName: string;
  language: Language;
  notes?: string;
  status: SubmissionStatus;
  uploadedAt: string;
  isActive: boolean;
  compileLog?: string;
}

export type MatchStatus = "scheduled" | "running" | "finished";
export type MatchStage = "prelims" | "finals";

export interface MatchParticipant {
  teamId: Id;
  teamName: string;
  roundsWon: number;
  eloChange?: number;
}

export interface Match {
  id: Id;
  stage: MatchStage;
  status: MatchStatus;
  mapName: string;
  participants: MatchParticipant[]; // 2 in prelims, N in free-for-all finals
  winnerTeamId?: Id;
  playedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  teamId: Id;
  teamName: string;
  elo: number;
  wins: number;
  losses: number;
  trend?: number; // unused by the UI; backend may still send it
}

export interface Announcement {
  id: Id;
  title: string;
  body: string;
  postedAt: string;
}

// ---- Request payloads ----

export interface MessageResponse {
  ok: boolean;
  message: string;
}

export interface LoginRequest {
  /** Email address or username. */
  email: string;
  password: string;
}

/** Teams are 2-3 people: the person signing up (captain) plus 1-2 teammates. */
export const MIN_TEAMMATES = 1;
export const MAX_TEAMMATES = 2;

export interface TeammateInput {
  name: string;
  email: string;
}

/** An invited teammate creating their own login. `email` must be the invited address. */
export interface JoinRequest {
  username: string;
  email: string;
  password: string;
  displayName: string;
}

export interface SignupRequest {
  username: string;
  email: string;
  password: string;
  displayName: string;
  /** Registered together with the account; the signing-up user becomes captain. */
  team: {
    name: string;
    members: TeammateInput[];
  };
}

