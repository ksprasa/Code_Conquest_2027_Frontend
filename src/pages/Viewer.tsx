import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ReplayViewer from "../components/ReplayViewer";
import { Notice, PageHeader } from "../components/ui";
import { parseReplay, Replay } from "../replay/replay";

/**
 * Local replay viewer: upload a replay.json produced by the engine (./conquest) and watch it.
 * Nothing is sent to the server; the file is read in the browser.
 * /viewer?src=<url> loads a replay from a URL instead (e.g. a link from a match page); &t=<turn> opens at that turn.
 */
export default function Viewer() {
  const [replay, setReplay] = useState<Replay | null>(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [params] = useSearchParams();
  const src = params.get("src");

  useEffect(() => {
    if (!src) return;
    let cancelled = false;
    fetch(src)
      .then((res) => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.text(); })
      .then((text) => { if (!cancelled) { setReplay(parseReplay(text)); setFileName(src.split("/").pop() || src); } })
      .catch((e) => !cancelled && setError(`Could not load ${src}: ${(e as Error).message}`));
    return () => { cancelled = true; };
  }, [src]);

  const load = async (f: File | undefined) => {
    if (!f) return;
    setError("");
    try {
      setReplay(parseReplay(await f.text()));
      setFileName(f.name);
    } catch (e) {
      setError(`${f.name}: ${(e as Error).message}`);
    }
  };

  const r = replay;
  const mode = r ? (r.num_players === 4 ? "free-for-all" : r.num_players === 2 ? "1v1" : "solo") : "";

  return (
    <div className="container page">
      <PageHeader
        title="Replay viewer"
        subtitle={r
          ? <>{fileName} · {mode} · {r.width}×{r.height} · seed {r.seed} · {r.result.turns_played} turns</>
          : <>Watch a match you ran locally with the engine.</>}
        actions={<>
          <input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
          <button className="btn btn-primary" onClick={() => input.current?.click()}>{r ? "Open another replay" : "Upload replay"}</button>
        </>}
      />
      {error && <Notice tone="error">{error}</Notice>}

      {r ? (
        <div
          className="section"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files[0]); }}
        >
          <ReplayViewer replay={r} initialTurn={Number(params.get("t")) || 0} />
        </div>
      ) : (
        <div
          className={`cc-drop section ${over ? "over" : ""}`}
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); load(e.dataTransfer.files[0]); }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        >
          <div className="cc-drop-icon">
            <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden><path fill="#fff" d="M8 5v14l11-7z" /></svg>
          </div>
          <h2>Drop a <code>replay.json</code> to watch the match</h2>
          <p>or click anywhere here to choose a file. It's read in your browser and never uploaded.</p>
          <div className="cc-steps">
            <span><b>1</b> <code>make</code> in Engine/</span>
            <span><b>2</b> <code>./conquest botA botB</code></span>
            <span><b>3</b> drop the <code>replay.json</code> it writes</span>
          </div>
        </div>
      )}
    </div>
  );
}
