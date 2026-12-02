// Mock data so every page renders without a backend.
// Remove or ignore once the backend is live (set VITE_USE_MOCKS=false).
import type {
  Announcement, LeaderboardEntry, Match, Submission, Team, User,
} from "../api/types";

// Placeholder names: "Team #1", "Team #2", …
const teamNames = Array.from({ length: 12 }, (_, i) => `Team #${i + 1}`);

export const mockLeaderboard: LeaderboardEntry[] = teamNames.map((name, i) => ({
  rank: i + 1,
  teamId: `t${i + 1}`,
  teamName: name,
  elo: 1820 - i * 47 + (i % 3) * 9,
  wins: 24 - i,
  losses: 3 + i,
  trend: [32, -12, 18, 0, -25, 41, 7, -8, 15, -3, 22, -19][i],
}));

export const mockUser: User = {
  id: "u1",
  username: "member1",
  email: "you@example.com",
  displayName: "Member #1",
  teamId: "t1",
  createdAt: "2026-11-01T10:00:00Z",
};

export const mockTeam: Team = {
  id: "t1",
  name: "Team #1",
  members: [
    { name: "Member #1", email: "you@example.com", role: "captain" },
    { name: "Member #2", email: "member2@example.com", role: "member", invited: true },
    { name: "Member #3", email: "member3@example.com", role: "member", invited: true },
  ],
  elo: 1820,
  rank: 1,
  wins: 24,
  losses: 3,
  activeSubmissionId: "s3",
  createdAt: "2026-11-01T10:00:00Z",
};

export const mockSubmissions: Submission[] = [
  { id: "s3", teamId: "t1", fileName: "bot_v3.py", language: "Python", status: "ready", uploadedAt: "2026-11-21T18:20:00Z", isActive: true, notes: "Latest version" },
  { id: "s2", teamId: "t1", fileName: "bot_v2.py", language: "Python", status: "failed", uploadedAt: "2026-11-20T11:05:00Z", isActive: false, compileLog: "SyntaxError: invalid syntax (line 88)" },
  { id: "s1", teamId: "t1", fileName: "bot_v1.py", language: "Python", status: "ready", uploadedAt: "2026-11-18T09:40:00Z", isActive: false },
];

const maps = ["Map A", "Map B", "Map C", "Map D", "Map E"];

export const mockMatches: Match[] = Array.from({ length: 14 }, (_, i) => {
  const a = mockLeaderboard[i % 12];
  const b = mockLeaderboard[(i * 5 + 3) % 12];
  const finished = i > 1;
  const aWins = (i % 3) !== 0;
  return {
    id: `m${100 + i}`,
    stage: "prelims",
    status: i === 0 ? "running" : i === 1 ? "scheduled" : "finished",
    mapName: maps[i % maps.length],
    participants: [
      { teamId: a.teamId, teamName: a.teamName, roundsWon: finished ? (aWins ? 3 : 1) : 0, eloChange: finished ? (aWins ? 14 : -14) : undefined },
      { teamId: b.teamId, teamName: b.teamName, roundsWon: finished ? (aWins ? 1 : 3) : 0, eloChange: finished ? (aWins ? -14 : 14) : undefined },
    ],
    winnerTeamId: finished ? (aWins ? a.teamId : b.teamId) : undefined,
    playedAt: new Date(Date.UTC(2026, 11, 6, 16 - i, 0)).toISOString(),
  } satisfies Match;
});

// A free-for-all finals example
mockMatches.push({
  id: "m200",
  stage: "finals",
  status: "scheduled",
  mapName: "Grand Arena",
  participants: mockLeaderboard.slice(0, 4).map((t) => ({ teamId: t.teamId, teamName: t.teamName, roundsWon: 0 })),
  playedAt: "2027-01-05T10:00:00Z",
});

export const mockAnnouncements: Announcement[] = [
  { id: "a1", title: "Registration is open", body: "Form a team of 2 or 3. Registration stays open until prelims end on Dec 10.", postedAt: "2026-11-20T09:00:00Z" },
  { id: "a2", title: "Prelims dates", body: "Prelims run Dec 4–10; the finals are on Jan 5.", postedAt: "2026-11-21T12:00:00Z" },
  { id: "a3", title: "Rules drop with prelims", body: "The full rulebook, bot API and replay viewer go live when prelims open.", postedAt: "2026-11-22T08:00:00Z" },
];

export const mapNames = maps;
