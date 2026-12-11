import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { REGISTRATIONS_OPEN } from "../flags";
import { ApiError } from "../api/client";
import { Card, ErrorNote, Field } from "../components/ui";

export default function Login() {
  const { login, resendOtp } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await login({ email, password }); nav("/team"); }
    catch (err) {
      if (err instanceof ApiError && err.status === 403 && email.includes("@")) {
        // Account exists but email isn't verified yet: send a fresh code and go verify.
        await resendOtp(email).catch(() => {});
        return nav(`/verify-email?sent=1&next=/team&email=${encodeURIComponent(email)}`);
      }
      setError(err instanceof Error ? err.message : "Login failed");
    }
    finally { setBusy(false); }
  };

  return (
    <div className="container page auth-page">
      <Card title="Log in">
        {error && <ErrorNote message={error} />}
        <form className="form" onSubmit={onSubmit}>
          <Field label="Email or username"><input required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></Field>
          <Field label="Password"><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
          <div className="row-between small">
            <label className="check"><input type="checkbox" /> Remember me</label>
            <Link to="/forgot-password" className="link">Forgot password?</Link>
          </div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        </form>
        {REGISTRATIONS_OPEN ? (
          <>
            <p className="small muted center">No account? <Link to="/signup" className="link">Register a team</Link></p>
            <p className="small muted center">Added to a team by your captain? <Link to="/join" className="link">Create your login</Link></p>
          </>
        ) : (
          <p className="small muted center">Registrations are closed.</p>
        )}
      </Card>
    </div>
  );
}
