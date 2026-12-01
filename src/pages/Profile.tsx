import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../auth";
import { Card, Field, Notice, PageHeader } from "../components/ui";
import { formatDate } from "../hooks";

export default function Profile() {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  if (!user) return <Navigate to="/login" replace />;

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await api.users.updateProfile({ displayName: String(f.get("displayName")) });
    setSaved(true);
  };

  return (
    <div className="container page narrow">
      <PageHeader title="Your profile" subtitle={`@${user.username} · joined ${formatDate(user.createdAt)}`} />
      <Card title="Details">
        {saved && <Notice tone="success">Saved (mock).</Notice>}
        <form className="form" onSubmit={onSubmit}>
          <Field label="Display name"><input name="displayName" defaultValue={user.displayName} /></Field>
          <Field label="Email"><input defaultValue={user.email} disabled /></Field>
          <button className="btn btn-primary">Save changes</button>
        </form>
      </Card>
      <Card title="Security" className="section">
        <form className="form" onSubmit={(e) => e.preventDefault()}>
          <Field label="Current password"><input type="password" /></Field>
          <Field label="New password"><input type="password" /></Field>
          <button className="btn btn-ghost" title="BACKEND HOOK: POST /api/users/me/password">Change password</button>
        </form>
      </Card>
    </div>
  );
}
