import { Link } from "react-router-dom";

/** Placeholder for pages that stay closed until prelims open (rules, viewer, leaderboard, matches). */
export default function ComingSoon({ what }: { what: string }) {
  return (
    <div className="container page narrow center">
      <h1>{what}</h1>
      <p className="muted">Opens when prelims start. Check the schedule for dates.</p>
      <Link to="/schedule" className="btn btn-primary">View schedule</Link>
    </div>
  );
}
