import { Link } from "react-router-dom";
import api from "../api/client";
import { Card, Loading, PageHeader, Stat } from "../components/ui";
import { useAsync } from "../hooks";

export default function Team() {
  const { data: team, loading } = useAsync(() => api.teams.mine());
  if (loading || !team) return <div className="container page"><Loading /></div>;

  return (
    <div className="container page">
      <PageHeader
        title={team.name}
        subtitle={team.country}
        actions={<><Link to="/submit" className="btn btn-primary">Upload bot</Link></>}
      />
      <div className="stats">
        <Stat label="Rank" value={`#${team.rank}`} />
        <Stat label="Elo" value={team.elo} />
        <Stat label="Wins" value={team.wins} />
        <Stat label="Losses" value={team.losses} />
      </div>
      <div className="grid-2 section">
        <Card title="Members">
          <ul className="member-list">
            {team.members.map((m) => (
              <li key={m.userId}><span className="avatar">{m.username[0].toUpperCase()}</span>{m.username}<span className="muted small">{m.role}</span></li>
            ))}
          </ul>
          <div className="row">
            <input type="email" placeholder="Invite by email" />
            <button className="btn btn-ghost btn-sm" title="BACKEND HOOK: POST /api/teams/:id/invites">Invite</button>
          </div>
        </Card>
        <Card title="Team settings">
          <p className="muted small">Placeholder actions. None of these are wired up yet.</p>
          <div className="stack">
            <button className="btn btn-ghost">Edit team details</button>
            <button className="btn btn-ghost">Transfer captaincy</button>
            <button className="btn btn-danger">Leave team</button>
          </div>
        </Card>
      </div>
    </div>
  );
}
