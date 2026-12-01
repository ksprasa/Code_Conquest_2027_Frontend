import { useState, type FormEvent } from "react";
import { Card, Field, Notice } from "../components/ui";

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    // BACKEND HOOK: POST /api/auth/forgot-password
    setSent(true);
  };
  return (
    <div className="container page auth-page">
      <Card title="Reset password">
        {sent ? <Notice tone="success">If that email exists, a reset link is on its way (frontend only).</Notice> : (
          <form className="form" onSubmit={onSubmit}>
            <Field label="Email"><input type="email" required /></Field>
            <button className="btn btn-primary btn-block">Send reset link</button>
          </form>
        )}
      </Card>
    </div>
  );
}
