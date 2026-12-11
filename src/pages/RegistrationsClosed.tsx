import { Link } from "react-router-dom";
import { Card } from "../components/ui";

/** Shown at /signup and /join once registration has closed. */
export default function RegistrationsClosed() {
  return (
    <div className="container page auth-page">
      <Card title="Registrations are closed">
        <p className="small muted">Registration for Code Conquest 2027 has closed, so new teams and logins can't be created.</p>
        <p className="small muted center">Already registered? <Link to="/login" className="link">Log in</Link></p>
      </Card>
    </div>
  );
}
