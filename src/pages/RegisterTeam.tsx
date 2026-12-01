import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/client";
import { Card, ErrorNote, Field, Notice, PageHeader } from "../components/ui";

const MIN_MEMBERS = 2;
const MAX_MEMBERS = 3;

export default function RegisterTeam() {
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [country, setCountry] = useState("India");
  const [phone, setPhone] = useState("");
  const [emails, setEmails] = useState<string[]>([""]);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const setEmail = (i: number, v: string) => setEmails(emails.map((e, j) => (j === i ? v : e)));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (emails.filter(Boolean).length < MIN_MEMBERS - 1) return setError(`Teams need ${MIN_MEMBERS} to ${MAX_MEMBERS} members: invite at least one teammate.`);
    if (!agree) return setError("You must accept the rules.");
    setBusy(true); setError(null);
    try {
      await api.teams.register({
        name, country, contactPhone: phone || undefined,
        memberEmails: emails.filter(Boolean), agreeToRules: agree,
      });
      setDone(true);
      setTimeout(() => nav("/team"), 1200);
    } catch (err) { setError(err instanceof Error ? err.message : "Registration failed"); }
    finally { setBusy(false); }
  };

  return (
    <div className="container page narrow">
      <PageHeader title="Register your team" subtitle="You will be the team captain. Teammates get an invite by email." />
      <Card>
        {done && <Notice tone="success">Team registered! Redirecting…</Notice>}
        {error && <ErrorNote message={error} />}
        <form className="form" onSubmit={onSubmit}>
          <Field label="Team name" hint="3–24 characters. Shown on the leaderboard.">
            <input required minLength={3} maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Country"><input required value={country} onChange={(e) => setCountry(e.target.value)} /></Field>
          <Field label="Contact phone" hint="Optional. Only used by organisers.">
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>

          <fieldset className="fieldset">
            <legend>Teammates ({emails.length}/{MAX_MEMBERS - 1} invites, at least {MIN_MEMBERS - 1})</legend>
            {emails.map((em, i) => (
              <div className="row" key={i}>
                <input type="email" required={i < MIN_MEMBERS - 1} placeholder="teammate@example.com" value={em} onChange={(e) => setEmail(i, e.target.value)} />
                {emails.length > MIN_MEMBERS - 1 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEmails(emails.filter((_, j) => j !== i))} aria-label="Remove">✕</button>}
              </div>
            ))}
            {emails.length < MAX_MEMBERS - 1 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEmails([...emails, ""])}>+ Add teammate</button>
            )}
          </fieldset>

          <label className="check">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            I have read and agree to the <a href="/rules" className="link">rules</a>.
          </label>
          <button className="btn btn-primary" disabled={busy}>{busy ? "Submitting…" : "Register team"}</button>
        </form>
      </Card>
    </div>
  );
}
