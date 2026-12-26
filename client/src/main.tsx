import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./theme.css";

// Standalone entry for the Vercel build. The site has no server actions and
// makes no network requests of its own, so no query client is needed; quest
// progress, game progress and studio creations live in localStorage.
const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("missing root element");
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
