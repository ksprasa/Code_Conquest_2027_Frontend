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
  userId: Id;
  username: string;
  role: "captain" | "member";
}

export interface Team {
  id: Id;
  name: string;
  country: string;
  members: TeamMember[];
  elo: number;
  rank: number;
  wins: number;
  losses: number;
  activeSubmissionId?: Id;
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
  trend: number; // elo change over last 24h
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

export interface SignupRequest {
  username: string;
  email: string;
  password: string;
  displayName: string;
}

export interface TeamRegistrationRequest {
  name: string;
  country: string;
  memberEmails: string[];
  contactPhone?: string;
  agreeToRules: boolean;
}

