import { createRoot } from "react-dom/client";
import { AiConnect } from "@tensorpass/aiconnect";
import { App } from "./App";
import "./studio.css";
const siteKey = import.meta.env.VITE_TENSORPASS_SITE_KEY?.trim();
function connect() {
  if (!siteKey?.match(/^tpk_\S+$/)) return null;
  try {
    return new AiConnect({ siteKey });
  } catch {
    return null;
  }
}
createRoot(document.getElementById("root")!).render(<App connect={connect} />);
