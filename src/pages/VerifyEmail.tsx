import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth";
import { Card, ErrorNote, Field, Notice } from "../components/ui";

/** Step 2 of signup (and of logging in to an unverified account): enter the emailed code. */
export default function VerifyEmail() {
  const { verifyOtp, resendOtp } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(params.get("sent") ? `We sent a 6-digit code to ${params.get("email")}.` : null);
  const next = params.get("next") ?? "/register-team";

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await verifyOtp(email, code); nav(next); }
    catch (err) { setError(err instanceof Error ? err.message : "Verification failed"); }
    finally { setBusy(false); }
  };

  const onResend = async () => {
    if (!email) return setError("Enter your email first.");
    setError(null);
    // The backend sends at most one code per minute, so word this carefully.
    try { await resendOtp(email); setInfo(`If no code was sent to ${email} in the last minute, a new one is on its way. Check spam too.`); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not resend code"); }
  };

  return (
    <div className="container page auth-page">
      <Card title="Verify your email">
        {info && <Notice tone="success">{info}</Notice>}
        {error && <ErrorNote message={error} />}
        <form className="form" onSubmit={onSubmit}>
          <Field label="Email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <Field label="Verification code" hint="6 digits, expires in a few minutes">
            <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code"
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          </Field>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? "Verifying…" : "Verify and continue"}</button>
          <button type="button" className="btn btn-ghost btn-block" onClick={onResend}>Resend code</button>
        </form>
      </Card>
    </div>
  );
}
