import { getCrmSessionToken, getLeadsAuthPassword } from "../../pages/objection-training/leadsAuthSession.js";

const API_BASE = (import.meta.env.VITE_API_BASE || "/php").replace(/\/$/, "");

function authHeaders(extra = {}) {
  const headers = { Accept: "application/json", ...extra };
  const password = getLeadsAuthPassword();
  const session = getCrmSessionToken();
  if (password) headers["X-Leads-Password"] = password;
  if (session) headers["X-Crm-Session"] = session;
  return headers;
}

async function parseVoiceResponse(res) {
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {
      ok: false,
      error:
        res.status === 404
          ? "Brak voice_command.php na serwerze. Wgraj php/api/voice_command.php i voice_command_lib.php."
          : `Nieprawidłowa odpowiedź (HTTP ${res.status})`,
    };
  }
  if (!res.ok || data.ok === false) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.payload = data;
    throw err;
  }
  return data;
}

export async function sendVoiceCommand({ text = "", audio = null, context = {}, history = [] }) {
  const payload = {
    text: String(text || "").trim(),
    context: context && typeof context === "object" ? context : {},
    history: Array.isArray(history) ? history : [],
  };
  if (audio) {
    const fd = new FormData();
    const name = audio.name || "voice.webm";
    fd.append("audio", audio, name);
    fd.append("payload", JSON.stringify(payload));
    const res = await fetch(`${API_BASE}/api/voice_command.php`, {
      method: "POST",
      headers: authHeaders(),
      body: fd,
    });
    return parseVoiceResponse(res);
  }
  const res = await fetch(`${API_BASE}/api/voice_command.php`, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  return parseVoiceResponse(res);
}
