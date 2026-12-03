import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth";
import { Card, ErrorNote, Field } from "../components/ui";

/**
 * Invited teammates create their own login here (linked from the invite email as
 * /join?email=...). The email must be the one the captain added; the account is
 * linked to that team once the emailed code is verified.
 */
export default function Join() {
  const { join } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    username: "", displayName: "", email: params.get("email") ?? "", password: "", confirm: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setBusy(true); setError(null);
    try {
      const { confirm: _confirm, ...account } = form;
      await join({ ...account, email: account.email.trim(), displayName: account.displayName.trim() });
      nav(`/verify-email?sent=1&email=${encodeURIComponent(account.email.trim())}`);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not create your login"); }
    finally { setBusy(false); }
  };

  return (
    <div className="container page auth-page">
      <Card title="Join your team">
        <p className="small muted">Your captain added you to their Code Conquest team. Create your login with the email address they used, and you'll see your team once you verify it.</p>
        {error && <ErrorNote message={error} />}
        <form className="form" onSubmit={onSubmit}>
          <Field label="Email" hint="The address your captain added"><input type="email" required value={form.email} onChange={set("email")} autoComplete="email" /></Field>
          <div className="grid-2 tight">
            <Field label="Username"><input required pattern="[a-zA-Z0-9_]{3,20}" title="3–20 letters, digits or _" value={form.username} onChange={set("username")} autoComplete="username" /></Field>
            <Field label="Full name"><input required maxLength={60} value={form.displayName} onChange={set("displayName")} autoComplete="name" /></Field>
          </div>
          <div className="grid-2 tight">
            <Field label="Password" hint="At least 8 characters"><input type="password" required value={form.password} onChange={set("password")} autoComplete="new-password" /></Field>
            <Field label="Confirm password"><input type="password" required value={form.confirm} onChange={set("confirm")} autoComplete="new-password" /></Field>
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Creating…" : "Create login"}</button>
        </form>
        <p className="small muted center">Already have a login? <Link to="/login" className="link">Log in</Link></p>
        <p className="small muted center">Registering a new team? <Link to="/signup" className="link">Sign up as captain</Link></p>
      </Card>
    </div>
  );
}
