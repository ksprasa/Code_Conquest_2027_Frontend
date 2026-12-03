import { useMemo, useState } from "react";
import api from "../api/client";
import { Card, ErrorNote, Loading, PageHeader } from "../components/ui";
import { useAsync } from "../hooks";

export default function Leaderboard() {
  const { data, loading, error } = useAsync(() => api.leaderboard.get());
  const [q, setQ] = useState("");
  const rows = useMemo(
    () => (data ?? []).filter((r) => r.teamName.toLowerCase().includes(q.toLowerCase())),
    [data, q],
  );

  return (
    <div className="container page">
      <PageHeader title="Leaderboard" subtitle="Prelims · ranked by Elo. Updated by the organisers after each round."
        actions={<input className="search" placeholder="Search teams" value={q} onChange={(e) => setQ(e.target.value)} />} />
      <Card>
        {loading ? <Loading /> : error ? <ErrorNote message={error} /> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>#</th><th>Team</th><th className="num">Elo</th><th className="num">24h</th><th className="num">W–L</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.teamId} className={r.rank <= 3 ? `podium podium-${r.rank}` : ""}>
                    <td className="mono">{r.rank}</td>
                    <td><strong>{r.teamName}</strong></td>
                    <td className="num mono">{r.elo}</td>
                    <td className={`num mono ${r.trend > 0 ? "text-green" : r.trend < 0 ? "text-red" : "muted"}`}>{r.trend > 0 ? `+${r.trend}` : r.trend}</td>
                    <td className="num mono">{r.wins}–{r.losses}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
