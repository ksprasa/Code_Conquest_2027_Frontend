import { Component, StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./auth";
import "./styles/global.css";

// A lazy chunk from an older deploy can disappear; reload once to get the current build.
window.addEventListener("vite:preloadError", () => {
  try {
    if (sessionStorage.getItem("cc_reloaded")) return;
    sessionStorage.setItem("cc_reloaded", "1");
  } catch { /* storage unavailable */ }
  window.location.reload();
});

/** Without this, any render error leaves a blank page. Show a way out instead. */
class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error(error, info.componentStack); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
        <h1>Something went wrong</h1>
        <p>Please reload the page. If it keeps happening, let the organisers know.</p>
        <button onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
