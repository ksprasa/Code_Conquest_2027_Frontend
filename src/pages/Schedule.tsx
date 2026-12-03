import { PageHeader } from "../components/ui";

const events = [
  { date: "Nov 20, 2026", title: "Registration opens", body: "Sign up and register your team.", done: true },
  { date: "Dec 4–10, 2026", title: "Prelims (1v1, Elo paired)", body: "Submit your bot any time. We run everyone's active bots and update the leaderboard periodically, so it won't change the moment you upload. You can still register and join during prelims." },
  { date: "Dec 10, 2026", title: "Registration closes", body: "Registration closes when prelims end." },
  { date: "Jan 4, 2027", title: "Finals (free-for-all)", body: "Top teams compete live." },
];

export default function Schedule() {
  return (
    <div className="container page narrow">
      <PageHeader title="Schedule" subtitle="Key dates for the competition." />
      <ol className="timeline">
        {events.map((e) => (
          <li key={e.title} className={e.done ? "done" : ""}>
            <span className="timeline-date">{e.date}</span>
            <strong>{e.title}</strong>
            <p className="muted">{e.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
