import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MAX_TEAMMATES, MIN_TEAMMATES, type TeammateInput } from "../api/types";
import { useAuth } from "../auth";
import { Card, ErrorNote, Field } from "../components/ui";

const emptyMate = (): TeammateInput => ({ name: "", email: "" });

/** Sign up = create the captain's account and register the whole team (2–3 people). */
export default function Signup() {
  const { signup } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ username: "", displayName: "", email: "", password: "", confirm: "" });
  const [teamName, setTeamName] = useState("");
  const [mates, setMates] = useState<TeammateInput[]>(() => Array.from({ length: MIN_TEAMMATES }, emptyMate));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  const setMate = (i: number, k: keyof TeammateInput, v: string) =>
    setMates(mates.map((m, j) => (j === i ? { ...m, [k]: v } : m)));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    const members = mates.map((m) => ({ name: m.name.trim(), email: m.email.trim() }));
    const emails = [form.email, ...members.map((m) => m.email)].map((x) => x.trim().toLowerCase());
    if (new Set(emails).size !== emails.length) return setError("Each team member needs a different email.");
    setBusy(true); setError(null);
    try {
      const { confirm: _confirm, ...account } = form;
      await signup({ ...account, team: { name: teamName.trim(), members } });
      nav(`/verify-email?sent=1&email=${encodeURIComponent(account.email)}`);
    } catch (err) { setError(err instanceof Error ? err.message : "Sign up failed"); }
    finally { setBusy(false); }
  };

  return (
    <div className="container page auth-page wide">
      <Card title="Register your team">
        <p className="small muted">Code Conquest is played in teams of 2 or 3. You'll be the team captain and manage the team. Once you verify your email, your teammates get an invite to create their own login.</p>
        {error && <ErrorNote message={error} />}
        <form className="form" onSubmit={onSubmit}>
          <fieldset className="fieldset">
            <legend>Your account (captain)</legend>
            <div className="grid-2 tight">
              <Field label="Username"><input required pattern="[a-zA-Z0-9_]{3,20}" title="3–20 letters, digits or _" value={form.username} onChange={set("username")} autoComplete="username" /></Field>
              <Field label="Full name"><input required maxLength={60} value={form.displayName} onChange={set("displayName")} autoComplete="name" /></Field>
            </div>
            <Field label="Email"><input type="email" required value={form.email} onChange={set("email")} autoComplete="email" /></Field>
            <div className="grid-2 tight">
              <Field label="Password" hint="At least 8 characters"><input type="password" required value={form.password} onChange={set("password")} autoComplete="new-password" /></Field>
              <Field label="Confirm password"><input type="password" required value={form.confirm} onChange={set("confirm")} autoComplete="new-password" /></Field>
            </div>
          </fieldset>

          <fieldset className="fieldset">
            <legend>Team</legend>
            <Field label="Team name" hint="3–50 letters, digits, spaces, _ or -. Shown on the leaderboard.">
              <input required minLength={3} maxLength={50} value={teamName} onChange={(e) => setTeamName(e.target.value)} />
            </Field>
            {mates.map((m, i) => (
              <div key={i} className="stack">
                <div className="row-between">
                  <span className="field-label">Teammate {i + 1}</span>
                  {mates.length > MIN_TEAMMATES && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMates(mates.filter((_, j) => j !== i))} aria-label={`Remove teammate ${i + 1}`}>✕</button>
                  )}
                </div>
                <div className="grid-2 tight">
                  <Field label="Full name"><input required maxLength={60} value={m.name} onChange={(e) => setMate(i, "name", e.target.value)} /></Field>
                  <Field label="Email"><input type="email" required value={m.email} onChange={(e) => setMate(i, "email", e.target.value)} /></Field>
                </div>
              </div>
            ))}
            {mates.length < MAX_TEAMMATES && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMates([...mates, emptyMate()])}>+ Add a third member</button>
            )}
          </fieldset>

          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Registering…" : "Register team"}</button>
        </form>
        <p className="small muted center">Already registered? <Link to="/login" className="link">Log in</Link></p>
      </Card>
    </div>
  );
}
