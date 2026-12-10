import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import "./index.css";

const root = document.getElementById("root")!;
const app = <BrowserRouter><App /></BrowserRouter>;
// Never hydrate an unrelated static page returned by a host's fallback rule.
const path = location.pathname.replace(/\/+$/, "") || "/";
if (root.dataset.prerenderPath === path) hydrateRoot(root, app);
else createRoot(root).render(app);
