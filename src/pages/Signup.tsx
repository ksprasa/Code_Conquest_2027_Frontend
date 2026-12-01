import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { Card, ErrorNote, Field } from "../components/ui";

export default function Signup() {
  const { signup } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ username: "", displayName: "", email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    setBusy(true); setError(null);
    try {
      const { confirm: _confirm, ...body } = form;
      await signup(body);
      nav(`/verify-email?sent=1&email=${encodeURIComponent(body.email)}`);
    } catch (err) { setError(err instanceof Error ? err.message : "Sign up failed"); }
    finally { setBusy(false); }
  };

  return (
    <div className="container page auth-page">
      <Card title="Create your account">
        {error && <ErrorNote message={error} />}
        <form className="form" onSubmit={onSubmit}>
          <div className="grid-2 tight">
            <Field label="Username"><input required pattern="[a-zA-Z0-9_]{3,20}" value={form.username} onChange={set("username")} /></Field>
            <Field label="Display name"><input required value={form.displayName} onChange={set("displayName")} /></Field>
          </div>
          <Field label="Email"><input type="email" required value={form.email} onChange={set("email")} /></Field>
          <div className="grid-2 tight">
            <Field label="Password" hint="At least 8 characters"><input type="password" required value={form.password} onChange={set("password")} /></Field>
            <Field label="Confirm password"><input type="password" required value={form.confirm} onChange={set("confirm")} /></Field>
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Creating…" : "Sign up"}</button>
        </form>
        <p className="small muted center">Already registered? <Link to="/login" className="link">Log in</Link></p>
      </Card>
    </div>
  );
}
