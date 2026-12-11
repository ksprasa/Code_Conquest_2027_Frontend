import { useState, type DragEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import type { Language } from "../api/types";
import { useAuth } from "../auth";
import { Badge, Card, ErrorNote, Field, Loading, Notice, PageHeader } from "../components/ui";
import { formatDate, useAsync } from "../hooks";

const MAX_KB = 1024; // 1 MB zip

export default function Submit() {
  const { user } = useAuth();
  const [tick, setTick] = useState(0); // bump to reload the history
  const { data: status } = useAsync(() => api.status.get());
  const { data, loading } = useAsync(
    () => (user ? api.submissions.list() : Promise.resolve([])),
    [user?.id, tick],
  );
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<Language>("Python");
  const [notes, setNotes] = useState("");
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const open = status?.submissionsOpen ?? true;

  if (!user) {
    return (
      <div className="container page narrow center">
        <h1>Submit your bot</h1>
        <p className="muted">Log in with your team account to upload a bot.</p>
        <Link to="/login" className="btn btn-primary">Log in</Link>
      </div>
    );
  }

  const pick = (f: File | undefined) => {
    setError(null); setMsg(null);
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".zip")) return setError("Upload your bot as a .zip file.");
    if (f.size > MAX_KB * 1024) return setError("That zip is larger than 1 MB.");
    setFile(f);
  };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return setError("Choose a zip file first.");
    setBusy(true); setError(null); setMsg(null);
    try {
      const s = await api.submissions.upload(file, language, notes);
      setMsg(`Uploaded ${s.fileName}.${s.isActive ? " It is now your active submission." : ""}`);
      setFile(null); setNotes(""); setTick((t) => t + 1);
    } catch (err) { setError(err instanceof Error ? err.message : "Upload failed"); }
    finally { setBusy(false); }
  };

  const activate = async (id: string) => {
    setError(null);
    try { await api.submissions.setActive(id); setTick((t) => t + 1); }
    catch (err) { setError(err instanceof Error ? err.message : "Couldn't change the active submission"); }
  };

  return (
    <div className="container page">
      <PageHeader title="Submit your bot" subtitle="Your active submission is used for ranked matches." />
      {!open && <Notice tone="info">Submissions are closed. Final submissions were taken at 00:00 on 11 Dec. Your team's history is below.</Notice>}
      <div className="grid-2">
        <Card title="Upload">
          {msg && <Notice tone="success">{msg}</Notice>}
          {error && <ErrorNote message={error} />}
          <form className="form" onSubmit={onSubmit}>
            <label
              className={`dropzone ${drag ? "drag" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
            >
              <input type="file" accept=".zip" hidden disabled={!open} onChange={(e) => pick(e.target.files?.[0])} />
              {file ? <><strong>{file.name}</strong><span className="muted small">{(file.size / 1024).toFixed(1)} KB · click to change</span></>
                : <><strong>Drop your bot's .zip here</strong><span className="muted small">or click to browse · .zip · max 1 MB</span></>}
            </label>
            <Field label="Language">
              <select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
                <option>Python</option><option>C++</option>
              </select>
            </Field>
            <Field label="Notes" hint="Optional. Only your team sees this.">
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            <button className="btn btn-primary" disabled={busy || !open}>{busy ? "Uploading…" : "Upload submission"}</button>
            <p className="muted small">
              Zip your bot folder: it must contain <span className="mono">bot.cmd</span> (at the top, or inside one
              folder) plus your source files, and a <span className="mono">Makefile</span> for C++. Up to 50 files and
              2 MB unzipped, 6 uploads per hour. We keep your latest 20.
              {" "}<Link to="/rules/submitting" className="link">Full guide →</Link>
            </p>
          </form>
        </Card>

        <Card title="Submission history">
          {loading ? <Loading /> : (data ?? []).length === 0 ? <p className="muted">Nothing uploaded yet.</p> : (
            <table className="table">
              <thead><tr><th>File</th><th>Status</th><th>Uploaded</th><th /></tr></thead>
              <tbody>
                {(data ?? []).map((s) => (
                  <tr key={s.id}>
                    <td><span className="mono">{s.fileName}</span><div className="muted small">{s.language}</div>
                      {s.notes && <div className="muted small">{s.notes}</div>}</td>
                    <td><Badge>{s.status}</Badge></td>
                    <td className="small">{formatDate(s.uploadedAt)}</td>
                    <td>{s.isActive ? <span className="badge badge-green">active</span>
                      : open && <button className="btn btn-ghost btn-sm" onClick={() => activate(s.id)}>Make active</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
