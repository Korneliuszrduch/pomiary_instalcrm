import { useEffect, useState } from "react";
import { peekCrmInvite, setCrmInvitePassword } from "../api/leads.js";
import "./IntegracjePage.css";

export default function UstawHasloPage() {
  const token = new URLSearchParams(window.location.search).get("token") || "";
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!token) {
      setError("Brak linku. Poproś o nowy mail.");
      return undefined;
    }
    peekCrmInvite(token).then((data) => {
      if (cancelled) return;
      if (!data.ok) {
        setError(data.error || "Link jest nieważny albo wygasł.");
        return;
      }
      setInfo(data);
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (done) {
    return (
      <div className="int-page">
        <div className="int-auth">
          <h1>Hasło zapisane</h1>
          <p>Możesz się zalogować e-mailem i tym hasłem.</p>
          <p>
            <a href="/crm-react/?page=leads" className="int-back">
              Przejdź do logowania
            </a>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="int-page">
      <div className="int-auth">
        <h1>Ustaw hasło</h1>
        {info ? (
          <p>
            {info.name} · {info.company}
            <br />
            {info.email}
          </p>
        ) : (
          <p>Sprawdzanie linku…</p>
        )}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            if (password !== repeat) {
              setError("Hasła nie są takie same.");
              return;
            }
            setSaving(true);
            const res = await setCrmInvitePassword(token, password);
            setSaving(false);
            if (!res.ok) {
              setError(res.error || "Nie udało się zapisać.");
              return;
            }
            setDone(true);
          }}
        >
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nowe hasło (min. 8 znaków)"
            minLength={8}
            required
            autoComplete="new-password"
          />
          <input
            type="password"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value)}
            placeholder="Powtórz hasło"
            minLength={8}
            required
            autoComplete="new-password"
          />
          <button type="submit" disabled={saving || !info}>
            {saving ? "Zapisywanie…" : "Zapisz hasło"}
          </button>
        </form>
        {error ? <p className="int-error">{error}</p> : null}
      </div>
    </div>
  );
}
