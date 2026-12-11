import { useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth";
import { REGISTRATIONS_OPEN } from "../flags";

const links = [
  { to: "/rules", label: "Rules" },
  { to: "/leaderboard", label: "Leaderboard" },
  { to: "/viewer", label: "Viewer" },
  { to: "/about", label: "About" },
  { to: "/schedule", label: "Schedule" },
];

// Dark = Sapphire Nightfall, light = Arctic Reflection (see styles/global.css).
type Theme = "dark" | "light";

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "dark" || saved === "light") return saved;
  } catch { /* ignore */ }
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function useTheme() {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", next); } catch { /* ignore */ }
    setTheme(next);
  };
  return [theme, toggle] as const;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();

  return (
    <div className="app">
      <header className="nav">
        <div className="container nav-inner">
          <Link to="/" className="brand" onClick={() => setOpen(false)}>
            <img className="brand-mark" src="/dice-white.png" alt="" aria-hidden />
            Code Conquest
          </Link>
          <button className="nav-toggle" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
          <nav className={`nav-links ${open ? "open" : ""}`} onClick={() => setOpen(false)}>
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) => (isActive ? "active" : "")}
              >{l.label}</NavLink>
            ))}
            <span className="nav-sep" />
            {user ? (
              <>
                <NavLink to="/team">Team</NavLink>
                <NavLink to="/submit">Submit</NavLink>
                <NavLink to="/profile">{user.displayName}</NavLink>
                <button className="btn btn-ghost btn-sm" onClick={logout}>Log out</button>
              </>
            ) : (
              <>
                <NavLink to="/login">Log in</NavLink>
                {REGISTRATIONS_OPEN && <Link to="/signup" className="btn btn-primary btn-sm">Sign up</Link>}
              </>
            )}
          </nav>
        </div>
      </header>

      <main><Outlet /></main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>© 2026 Code Conquest · Shaastra 2027</span>
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === "dark" ? "☀ Light mode" : "☾ Dark mode"}
          </button>
          <span className="footer-links">
            <Link to="/about">About</Link>
            <Link to="/faq">FAQ</Link>
            <Link to="/rules">Rules</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
