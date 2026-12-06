import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { Card, ErrorNote, Field, Notice } from "../components/ui";

/** Step 1: email → the backend mails a 6-digit code. Step 2: code + new password → signed in. */
export default function ForgotPassword() {
  const { forgotPassword, resetPassword } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!email) return setError("Enter your email first.");
    setBusy(true); setError(null);
    try {
      await forgotPassword(email);
      setStep(2);
      // The backend sends at most one code per minute, so word this carefully.
      setInfo(`If ${email} has an account, a 6-digit code is on its way (one per minute at most). Check spam too.`);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not send the code"); }
    finally { setBusy(false); }
  };

  const reset = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setBusy(true); setError(null);
    try { await resetPassword(email, code, password); nav("/team"); }
    catch (err) { setError(err instanceof Error ? err.message : "Reset failed"); }
    finally { setBusy(false); }
  };

  return (
    <div className="container page auth-page">
      <Card title="Reset password">
        {info && <Notice tone="success">{info}</Notice>}
        {error && <ErrorNote message={error} />}
        {step === 1 ? (
          <form className="form" onSubmit={send}>
            <Field label="Email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button>
          </form>
        ) : (
          <form className="form" onSubmit={reset}>
            <Field label="Email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
            <Field label="Code from the email" hint="6 digits, expires in a few minutes">
              <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code"
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            </Field>
            <Field label="New password" hint="At least 8 characters">
              <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Field label="Confirm new password">
              <input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </Field>
            <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Saving…" : "Set new password and sign in"}</button>
            <button type="button" className="btn btn-ghost btn-block" disabled={busy} onClick={() => send()}>Send a new code</button>
          </form>
        )}
      </Card>
    </div>
  );
}
