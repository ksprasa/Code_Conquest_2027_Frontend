import { useState, type DragEvent, type FormEvent } from "react";
import api from "../api/client";
import type { Language, Submission } from "../api/types";
import { Badge, Card, ErrorNote, Field, Loading, Notice, PageHeader } from "../components/ui";
import { formatDate, useAsync } from "../hooks";

const ACCEPT = ".py,.cpp";
const MAX_MB = 5;

export default function Submit() {
  const { data, loading } = useAsync(() => api.submissions.list());
  const [extra, setExtra] = useState<Submission[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<Language>("Python");
  const [notes, setNotes] = useState("");
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const list = [...extra, ...(data ?? [])].map((s) => ({ ...s, isActive: activeId ? s.id === activeId : s.isActive }));

  const pick = (f: File | undefined) => {
    setError(null);
    if (!f) return;
    if (f.size > MAX_MB * 1024 * 1024) return setError(`File is larger than ${MAX_MB} MB.`);
    setFile(f);
  };
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) return setError("Choose a file first.");
    setBusy(true); setError(null);
    try {
      const s = await api.submissions.upload(file, language, notes);
      setExtra([s, ...extra]);
      setMsg(`Uploaded ${s.fileName}. It is queued for compilation.`);
      setFile(null); setNotes("");
    } catch (err) { setError(err instanceof Error ? err.message : "Upload failed"); }
    finally { setBusy(false); }
  };

  const activate = async (id: string) => { await api.submissions.setActive(id); setActiveId(id); };

  return (
    <div className="container page">
      <PageHeader title="Submit your bot" subtitle="Your active submission is used for ranked matches." />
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
              <input type="file" accept={ACCEPT} hidden onChange={(e) => pick(e.target.files?.[0])} />
              {file ? <><strong>{file.name}</strong><span className="muted small">{(file.size / 1024).toFixed(1)} KB · click to change</span></>
                : <><strong>Drop your bot here</strong><span className="muted small">or click to browse · {ACCEPT} · max {MAX_MB} MB</span></>}
            </label>
            <Field label="Language">
              <select value={language} onChange={(e) => setLanguage(e.target.value as Language)}>
                <option>Python</option><option>C++</option>
              </select>
            </Field>
            <Field label="Notes" hint="Optional. Only your team sees this.">
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </Field>
            <button className="btn btn-primary" disabled={busy}>{busy ? "Uploading…" : "Upload submission"}</button>
          </form>
        </Card>

        <Card title="Submission history">
          {loading ? <Loading /> : (
            <table className="table">
              <thead><tr><th>File</th><th>Status</th><th>Uploaded</th><th /></tr></thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id}>
                    <td><span className="mono">{s.fileName}</span>{s.notes && <div className="muted small">{s.notes}</div>}
                      {s.compileLog && <div className="text-red small mono">{s.compileLog}</div>}</td>
                    <td><Badge>{s.status}</Badge></td>
                    <td className="small">{formatDate(s.uploadedAt)}</td>
                    <td>{s.isActive ? <span className="badge badge-green">active</span>
                      : s.status === "ready" && <button className="btn btn-ghost btn-sm" onClick={() => activate(s.id)}>Make active</button>}</td>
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
