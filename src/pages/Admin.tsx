import { Card, PageHeader, Stat } from "../components/ui";

/** Organiser dashboard placeholder. Gate this route behind an admin role once auth exists. */
export default function Admin() {
  return (
    <div className="container page">
      <PageHeader title="Organiser dashboard" subtitle="Placeholder. Not linked in the nav; visit /admin directly." />
      <div className="stats">
        <Stat label="Registered users" value="—" />
        <Stat label="Teams" value="—" />
        <Stat label="Submissions" value="—" />
        <Stat label="Matches today" value="—" />
      </div>
      <div className="grid-3 section">
        <Card title="Announcements"><textarea rows={4} placeholder="Write an announcement…" /><button className="btn btn-primary btn-sm">Post</button></Card>
        <Card title="Match runner"><p className="muted small">Start/stop the prelims queue, rerun matches.</p><button className="btn btn-ghost btn-sm">Pause queue</button></Card>
        <Card title="Maps"><p className="muted small">Upload and enable maps for the rotation.</p><button className="btn btn-ghost btn-sm">Upload map</button></Card>
      </div>
    </div>
  );
}
