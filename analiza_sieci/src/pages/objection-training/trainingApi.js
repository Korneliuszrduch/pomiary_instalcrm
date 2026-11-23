import { getCrmSessionToken, getLeadsAuthPassword } from "./leadsAuthSession.js";

const API_BASE = import.meta.env.VITE_API_BASE ?? "/php";

export { getLeadsAuthPassword, setLeadsAuthPassword } from "./leadsAuthSession.js";

function authHeaders(extra = {}) {
  const pwd = getLeadsAuthPassword();
  const headers = { Accept: "application/json", ...extra };
  if (pwd) headers["X-Leads-Password"] = pwd;
  return headers;
}

export async function postTrainingTurn(body) {
  const res = await fetch(`${API_BASE}/objection_training.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        data = JSON.parse(text.slice(start, end + 1));
      } catch {
        data = null;
      }
    }
  }
  if (!data || typeof data !== "object") {
    throw new Error("Serwer treningu nie odpowiedział poprawnie. Wgraj objection_training.php i objection_training_lib.php.");
  }
  if (!res.ok) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return data;
}

export async function fetchTrainingPublicConfig() {
  const res = await fetch(`${API_BASE}/objection_training_config.php`, {
    method: "GET",
    headers: authHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return data.config || {};
}

export async function transcribeTrainingAudio(blob, filename = "clip.webm") {
  const body = new FormData();
  body.append("audio", blob, filename);
  const res = await fetch(`${API_BASE}/objection_training_transcribe.php`, {
    method: "POST",
    headers: authHeaders(),
    body,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Odpowiedź transkrypcji nie jest poprawnym JSON.");
  }
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return String(data?.text || "").trim();
}
