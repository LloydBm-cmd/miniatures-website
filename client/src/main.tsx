import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./theme.css";

// Standalone entry for the Cloudflare Pages build. No query client is
// needed: the leaderboard and quest backend is plain fetch to /api
// (Pages Functions + D1, see functions/api/), and everything else lives
// in localStorage.
const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("missing root element");
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
