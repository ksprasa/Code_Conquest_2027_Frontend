import { useEffect, useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import api from "../api/client";
import { MAX_TEAMMATES, MIN_TEAMMATES, type Team as TeamData } from "../api/types";
import { useAuth } from "../auth";
import { REGISTRATIONS_OPEN } from "../flags";
import { Card, ErrorNote, Loading, Notice, PageHeader, Stat } from "../components/ui";
import { formatDate, useAsync } from "../hooks";

const MAX_MEMBERS = MAX_TEAMMATES + 1;
const MIN_MEMBERS = MIN_TEAMMATES + 1;

export default function Team() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <TeamView email={user.email} />;
}

function TeamView({ email }: { email: string }) {
  const { data, loading, error } = useAsync(() => api.teams.mine());
  const [team, setTeam] = useState<TeamData | null>(null);
  useEffect(() => { if (data) setTeam(data); }, [data]);

  const [invite, setInvite] = useState({ name: "", email: "" });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  const run = async (action: () => Promise<TeamData>, success: string) => {
    setBusy(true); setActionError(null); setInfo(null);
    try { setTeam(await action()); setInfo(success); return true; }
    catch (err) { setActionError(err instanceof Error ? err.message : "Something went wrong"); return false; }
    finally { setBusy(false); }
  };

  const onInvite = async (e: FormEvent) => {
    e.preventDefault();
    const body = { name: invite.name.trim(), email: invite.email.trim() };
    if (await run(() => api.teams.invite(body), `Invite sent to ${body.email}.`)) setInvite({ name: "", email: "" });
  };

  const onRemove = (email: string) => {
    if (!window.confirm(`Remove ${email} from the team?`)) return;
    void run(() => api.teams.remove(email), `Removed ${email}.`);
  };

  const onLeave = async () => {
    if (!window.confirm("Leave this team? You will lose access to its submissions.")) return;
    setLeaveError(null);
    try { await api.teams.leave(); window.location.assign("/"); }
    catch (err) { setLeaveError(err instanceof Error ? err.message : "Couldn't leave the team"); }
  };

  if (error) return <div className="container page"><ErrorNote message={error} /></div>;
  if (loading || !team) return <div className="container page"><Loading /></div>;
  // Teammates can see the team; only the captain can change who's on it.
  const isCaptain = team.members.some((m) => m.role === "captain" && m.email.toLowerCase() === email.toLowerCase());

  return (
    <div className="container page">
      <PageHeader
        title={team.name}
        subtitle={`${team.members.length} members · registered ${formatDate(team.createdAt)}`}
        actions={<span className="muted small">Bot submissions open with prelims</span>}
      />
      <div className="stats">
        <Stat label="Rank" value={team.rank == null ? "—" : `#${team.rank}`} />
        <Stat label="Elo" value={team.elo} />
        <Stat label="Wins" value={team.wins} />
        <Stat label="Losses" value={team.losses} />
      </div>
      <div className="grid-2 section">
        <Card title="Members">
          <ul className="member-list">
            {team.members.map((m) => (
              <li key={m.email}>
                <span className="avatar">{(m.name[0] ?? "?").toUpperCase()}</span>
                <span>{m.name}<br /><span className="small muted-inline">{m.email}</span></span>
                <span className="muted small">
                  {m.role === "captain" ? "captain" : m.joined ? "joined" : m.invited ? "invited" : "invite pending"}
                </span>
                {isCaptain && m.role === "member" && team.members.length > MIN_MEMBERS && (
                  <button type="button" className="btn btn-ghost btn-sm" disabled={busy}
                    onClick={() => onRemove(m.email)} aria-label={`Remove ${m.name}`}>✕</button>
                )}
              </li>
            ))}
          </ul>
          {info && <Notice tone="success">{info}</Notice>}
          {actionError && <ErrorNote message={actionError} />}
          {!isCaptain ? (
            <p className="muted small">Your team captain manages who's on the team.</p>
          ) : !REGISTRATIONS_OPEN ? (
            <p className="muted small">Registrations are closed, so new teammates can't be invited.</p>
          ) : team.members.length < MAX_MEMBERS ? (
            <form className="stack" onSubmit={onInvite}>
              <span className="field-label">Invite a teammate</span>
              <div className="row">
                <input required maxLength={60} placeholder="Full name" value={invite.name}
                  onChange={(e) => setInvite({ ...invite, name: e.target.value })} />
                <input type="email" required placeholder="teammate@example.com" value={invite.email}
                  onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
                <button className="btn btn-ghost btn-sm" disabled={busy}>{busy ? "Sending…" : "Invite"}</button>
              </div>
            </form>
          ) : (
            <p className="muted small">Your team is full ({MAX_MEMBERS} members). Remove someone to invite a replacement.</p>
          )}
        </Card>
        {!isCaptain && <Card title="Leave team">
          <p className="muted small">
            Leaving removes you from this team. Your captain can add you back or invite someone else.
            A team needs at least 2 members, so ask your captain to add a replacement first if you're one of two.
          </p>
          {leaveError && <ErrorNote message={leaveError} />}
          <button className="btn btn-danger" onClick={onLeave}>Leave team</button>
        </Card>}
      </div>
    </div>
  );
}
