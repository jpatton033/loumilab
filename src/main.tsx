import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import AppErrorBoundary from "./components/AppErrorBoundary";
import { recoverCurrentModuleLoad } from "./lib/moduleRecovery";
import "@fontsource/urbanist/500.css";
import "@fontsource/urbanist/600.css";
import "@fontsource/urbanist/700.css";
import "./index.css";

window.addEventListener("vite:preloadError", (event) => {
  if (recoverCurrentModuleLoad()) event.preventDefault();
});

const root = document.getElementById("root");
if (root) createRoot(root).render(<AppErrorBoundary><App /></AppErrorBoundary>);
