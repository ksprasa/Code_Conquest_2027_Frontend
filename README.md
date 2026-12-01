# Code Conquest frontend

Website for **Code Conquest**, a Battlecode-style programming competition where teams write bots that control a main rover and mini rovers on a turn-based grid map.

React 18 + TypeScript + Vite, React Router 6, plain CSS with design tokens. Every page the competition needs is here. Auth talks to the real backend ([Code_Conquest_2027_Backend](https://github.com/ksprasa/Code_Conquest_2027_Backend)); everything else still runs on mock data.

## Run

Requires Node.js 18+.

```bash
cp .env.example .env
npm install
npm run dev          # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server on port 5173, listening on all interfaces |
| `npm run build` | Type-check + production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run typecheck` | Type-check only |

## Environment

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_URL` | empty | Base URL for API calls. Leave empty in dev: Vite proxies `/api/*` to `localhost:4000`, so no CORS setup is needed. |
| `VITE_USE_MOCKS` | `true` | Return mock data instead of calling the backend. |
| `VITE_MOCK_AUTH` | value of `VITE_USE_MOCKS` | `false` sends login/signup/OTP to the backend even while other pages use mocks. Set `true` to run without the backend. |

To use real auth, run the backend on port 4000 (see its README) and keep `VITE_MOCK_AUTH=false`.

## Pages

| Route | Page | Purpose |
|---|---|---|
| `/` | Home | Hero, how it works, announcements, top 5 teams |
| `/about` | About | What the competition is, who can enter |
| `/rules`, `/docs`, `/leaderboard`, `/matches`, `/viewer` | Coming soon | Closed until prelims open (`ComingSoon.tsx`) |
| `/schedule` | Schedule | Timeline of competition dates |
| `/faq` | FAQ | Collapsible questions |
| `/contact` | Contact | Contact form |
| `/login`, `/signup`, `/forgot-password` | Auth | Account forms |
| `/verify-email` | Verify email | Enter the 6-digit code emailed after signup |
| `/register-team` | Team registration | Team name, country, phone, teammate invites, rules agreement |
| `/team` | Team dashboard | Rank, Elo, W/L, members, invite, settings |
| `/submit` | Bot submission | Drag-and-drop upload (Python or C++), notes, history, set active |
| `/profile` | Profile | Edit details, change password |
| `/admin` | Organiser dashboard | Placeholder admin tools (not in the nav) |
| `*` | 404 | Not found |

## Layout

```
index.html            HTML shell, loads fonts and src/main.tsx
vite.config.ts        dev server (port 5173) + /api proxy to :4000
public/               icons and logos
src/
├── main.tsx          React root: Router + AuthProvider
├── App.tsx           route table (add new pages here)
├── auth.tsx          AuthProvider / useAuth(): user + JWT, signup → verify → login
├── hooks.ts          useAsync() loader hook, formatDate()
├── api/
│   ├── types.ts      all data shapes (User, Team, Match, …) and request bodies
│   └── client.ts     the only file that calls the backend
├── mock/data.ts      mock teams, matches, submissions, announcements
├── components/       Layout, shared UI, home backdrop
├── pages/            one file per route
└── styles/global.css design tokens (:root vars) + all styles
```

## Status

| Area | State |
|---|---|
| All pages + responsive layout | Done |
| Signup → email code → login, logout, `/auth/me` | **Real** (JWT stored in localStorage) |
| Forgot password, "Remember me" | UI only, not wired |
| Profile, team registration + dashboard, bot submission | Mock |
| Announcements, contact form, admin | Mock |
| Signed-in route guards | None yet; pages don't redirect when logged out |
