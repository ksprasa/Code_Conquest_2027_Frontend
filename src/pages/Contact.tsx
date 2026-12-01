import { useState, type FormEvent } from "react";
import { Card, Field, Notice, PageHeader } from "../components/ui";

export default function Contact() {
  const [sent, setSent] = useState(false);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    // BACKEND HOOK: POST /api/contact (not implemented yet)
    setSent(true);
  };
  return (
    <div className="container page narrow">
      <PageHeader title="Contact the organisers" />
      <Card>
        {sent ? <Notice tone="success">Thanks! Your message has been recorded (frontend only, not sent yet).</Notice> : (
          <form className="form" onSubmit={onSubmit}>
            <Field label="Name"><input required /></Field>
            <Field label="Email"><input type="email" required /></Field>
            <Field label="Topic">
              <select><option>General</option><option>Bug report</option><option>Team / registration</option><option>Sponsorship</option></select>
            </Field>
            <Field label="Message"><textarea rows={5} required /></Field>
            <button className="btn btn-primary">Send</button>
          </form>
        )}
      </Card>
    </div>
  );
}
