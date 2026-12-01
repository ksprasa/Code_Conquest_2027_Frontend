import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="container page narrow center">
      <h1>404</h1>
      <p className="muted">This tile is a wall. Your rover has been destroyed.</p>
      <Link to="/" className="btn btn-primary">Back to base</Link>
    </div>
  );
}
