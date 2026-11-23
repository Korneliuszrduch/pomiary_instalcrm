import { useEffect, useState } from "react";
import { checkLeadsAuth, getCrmMe, verifyLeadsPassword } from "../api/leads.js";
import {
  applyCrmLoginResult,
  getCrmSessionToken,
  getLeadsAuthPassword,
  isLeadsPageUnlocked,
  setLeadsAuthUser,
  syncLeadsAuthPasswordFromStorage,
} from "./objection-training/leadsAuthSession.js";
import "./IntegracjePage.css";

function statusLabel(connected) {
  return connected ? "Połączona" : "Niepołączona";
}

export default function IntegracjePage() {
  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [me, setMe] = useState(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        syncLeadsAuthPasswordFromStorage();
        const cfg = await checkLeadsAuth();
        if (cancelled) return;
        const isConfigured = cfg?.configured === true;
        setConfigured(isConfigured);
        if (!isConfigured || (isLeadsPageUnlocked() && getLeadsAuthPassword())) {
          setUnlocked(true);
        }
      } catch {
        if (!cancelled) setUnlocked(true);
      } finally {
        if (!cancelled) setChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!unlocked) return undefined;
    let cancelled = false;
    setLoadError("");
    getCrmMe()
      .then((data) => {
        if (cancelled) return;
        if (!data?.ok) {
          setLoadError(data?.error || "Nie udało się wczytać konta.");
          return;
        }
        if (data.user) setLeadsAuthUser(data.user);
        setMe(data);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Nie udało się wczytać konta.");
      });
    return () => {
      cancelled = true;
    };
  }, [unlocked]);

  if (checking) {
    return (
      <div className="int-page">
        <p>Sprawdzanie dostępu…</p>
      </div>
    );
  }

  if (configured && !unlocked) {
    return (
      <div className="int-page">
        <div className="int-auth">
          <h1>Integracje</h1>
          <p>To samo hasło co do Leadów.</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthError("");
              const res = await verifyLeadsPassword(password);
              if (!res.ok) {
                setAuthError(res.error || "Nieprawidłowe hasło.");
                return;
              }
              setLeadsAuthPassword(password);
              if (res.user) setLeadsAuthUser(res.user);
              setLeadsPageUnlocked(true);
              setUnlocked(true);
              setPassword("");
            }}
          >
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Hasło"
              autoComplete="current-password"
            />
            <button type="submit">Zaloguj</button>
          </form>
          {authError ? <p className="int-error">{authError}</p> : null}
        </div>
      </div>
    );
  }

  const user = me?.user;
  const integrations = me?.integrations || {};
  const cards = [
    integrations.mail,
    integrations.openai,
    integrations.googleCalendar,
    integrations.googleDrive,
  ].filter(Boolean);

  return (
    <div className="int-page">
      <header className="int-header">
        <div>
          <p className="int-kicker">Konto #1 — właściciel</p>
          <h1>Integracje</h1>
          <p className="int-lead">
            {user
              ? `${user.name}${user.company ? ` · ${user.company}` : ""}${user.email ? ` · ${user.email}` : ""}`
              : "Podpięte od Twojego obecnego konta CRM. Nic z Netsendo."}
          </p>
        </div>
        <a href="/crm-react/?page=leads" className="int-back">
          ← Leady
        </a>
      </header>

      {loadError ? <p className="int-error">{loadError}</p> : null}

      <p className="int-count">
        Połączone: {me?.connectedCount ?? "…"} / {me?.totalCount ?? 4}
      </p>

      <div className="int-grid">
        {cards.map((item) => (
          <section key={item.id} className="int-card">
            <header>
              <h2>{item.label}</h2>
              <span className={item.connected ? "int-pill int-pill--ok" : "int-pill"}>
                {statusLabel(item.connected)}
              </span>
            </header>
            {item.id === "mail" ? (
              <p>
                {item.from ? `Nadawca: ${item.from}` : "Brak adresu w .env"}
                <br />
                Sposób: {item.how}
              </p>
            ) : null}
            {item.id === "openai" ? (
              <p>
                {item.connected
                  ? `Klucz platformy: ${item.hint}. Płatności idą na Twoje konto OpenAI.`
                  : "Brak OPENAI_API_KEY — CRM działa, tylko bez AI."}
              </p>
            ) : null}
            {item.id === "googleCalendar" ? (
              <p>
                {item.connected
                  ? "Kalendarz KJ z .env. Terminy przeglądów idą na to konto."
                  : "Brak GOOGLE_REFRESH_TOKEN."}
              </p>
            ) : null}
            {item.id === "googleDrive" ? (
              <p>
                {item.connected
                  ? "Dysk przeglądów z .env (przeglady@…)."
                  : "Brak GOOGLE_DRIVE_REFRESH_TOKEN."}
              </p>
            ) : null}
            <p className="int-note">Źródło: Twoje .env, nie panel Netsendo.</p>
          </section>
        ))}
      </div>
    </div>
  );
}
