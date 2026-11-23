import { useEffect, useState } from "react";
import {
  addCrmElectrician,
  checkLeadsAuth,
  createCrmCompany,
  getCrmTeam,
  sendCrmCompanyInvite,
  sendCrmMemberInvite,
  setCrmMemberStatus,
  verifyLeadsPassword,
} from "../api/leads.js";
import {
  applyCrmLoginResult,
  getCrmSessionToken,
  getLeadsAuthPassword,
  isLeadsPageUnlocked,
  setCrmSessionToken,
  setLeadsAuthPassword,
  setLeadsAuthUser,
  setLeadsPageUnlocked,
  syncLeadsAuthPasswordFromStorage,
} from "./objection-training/leadsAuthSession.js";
import "./IntegracjePage.css";
import "./FirmaPage.css";

function roleLabel(role) {
  if (role === "owner") return "Właściciel";
  return "Elektryk";
}

function formatWhen(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("pl-PL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function passwordWhenLabel(c) {
  if (c.passwordSetAt) return `Hasło od ${formatWhen(c.passwordSetAt)}`;
  if (c.inviteSentAt) return `Link wysłany ${formatWhen(c.inviteSentAt)} — jeszcze nie ustawił`;
  return "Jeszcze nie ustawił hasła";
}

export default function FirmaPage() {
  const [checking, setChecking] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [team, setTeam] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [companyForm, setCompanyForm] = useState({
    company: "",
    ownerName: "",
    email: "",
    password: "",
  });
  const [formError, setFormError] = useState("");
  const [companyError, setCompanyError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        syncLeadsAuthPasswordFromStorage();
        const cfg = await checkLeadsAuth();
        if (cancelled) return;
        const isConfigured = cfg?.configured === true;
        setConfigured(isConfigured);
        if (!isConfigured || (isLeadsPageUnlocked() && (getLeadsAuthPassword() || getCrmSessionToken()))) {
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
    getCrmTeam()
      .then((data) => {
        if (cancelled) return;
        if (!data?.ok) {
          setLoadError(data?.error || "Nie udało się wczytać zespołu.");
          return;
        }
        if (data.user) setLeadsAuthUser(data.user);
        setTeam(data);
      })
      .catch(() => {
        if (!cancelled) setLoadError("Nie udało się wczytać zespołu.");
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
          <h1>Firma</h1>
          <p>Właściciel: samo hasło Leadów. Elektryk: e-mail i swoje hasło.</p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAuthError("");
              const res = await verifyLeadsPassword(password, email);
              if (!res.ok) {
                setAuthError(res.error || "Nieprawidłowe hasło.");
                return;
              }
              applyCrmLoginResult(res, password);
              setUnlocked(true);
              setPassword("");
            }}
          >
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail (elektryk)"
              autoComplete="username"
            />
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

  const user = team?.user;
  const tenant = team?.tenant;
  const members = Array.isArray(team?.members) ? team.members : [];
  const companies = Array.isArray(team?.companies) ? team.companies : [];
  const canManage = user?.canManageTeam === true || user?.role === "owner";
  const canCreateCompany =
    user?.canCreateCompany === true && Number(user?.id) === 1 && Number(user?.tenantId) === 1;

  return (
    <div className="int-page">
      <header className="int-header">
        <div>
          <p className="int-kicker">Firma · tenant #{tenant?.id || 1}</p>
          <h1>{tenant?.name || "Twoja firma"}</h1>
          <p className="int-lead">
            {user
              ? `Zalogowany: ${user.name}${user.role === "owner" ? " (właściciel — kontakty całej firmy)" : " (elektryk — tylko Twoje kontakty)"}`
              : "Właściciel widzi kontakty firmy. Elektryk — tylko swoje."}
          </p>
        </div>
        <div className="firma-nav">
          <a href="/crm-react/?page=leads" className="int-back">
            ← Leady
          </a>
          <a href="/crm-react/?page=integracje" className="int-back">
            Integracje
          </a>
        </div>
      </header>

      {loadError ? <p className="int-error">{loadError}</p> : null}

      <p className="int-count">
        Osoby w tej firmie: {members.length || "…"}
        {user?.tenantId ? ` · firma #${user.tenantId}` : ""}
      </p>

      {canCreateCompany ? (
        <section className="firma-add">
          <h2>Panel dostawcy — firmy</h2>
          <p className="int-note">
            Tę listę widzisz tylko Ty jako dostawca oprogramowania. Nowa firma
            widzi wyłącznie siebie i swoich elektryków — nie inne firmy.
            Hasło startowe możesz pominąć i kliknąć „Wyślij link”.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setCompanyError("");
              setSaving(true);
              const res = await createCrmCompany(companyForm);
              setSaving(false);
              if (!res.ok) {
                setCompanyError(res.error || "Nie udało się utworzyć firmy.");
                return;
              }
              setTeam((prev) => ({ ...prev, companies: res.companies }));
              setCompanyForm({ company: "", ownerName: "", email: "", password: "" });
            }}
          >
            <input
              value={companyForm.company}
              onChange={(e) => setCompanyForm((f) => ({ ...f, company: e.target.value }))}
              placeholder="Nazwa firmy"
              required
            />
            <input
              value={companyForm.ownerName}
              onChange={(e) => setCompanyForm((f) => ({ ...f, ownerName: e.target.value }))}
              placeholder="Właściciel — imię i nazwisko"
              required
            />
            <input
              type="email"
              value={companyForm.email}
              onChange={(e) => setCompanyForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="E-mail do logowania właściciela"
              required
            />
            <input
              type="password"
              value={companyForm.password}
              onChange={(e) => setCompanyForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Hasło startowe (opcjonalne)"
              minLength={8}
            />
            <button type="submit" disabled={saving}>
              {saving ? "Zapisywanie…" : "Utwórz firmę"}
            </button>
          </form>
          {companyError ? <p className="int-error">{companyError}</p> : null}
          {companies.length > 1 ? (
            <div className="firma-table-wrap" style={{ marginTop: "1rem" }}>
              <table className="firma-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Firma</th>
                    <th>Właściciel</th>
                    <th>Osoby</th>
                    <th>Hasło</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {companies.map((c) => (
                    <tr key={c.id}>
                      <td>{c.id}</td>
                      <td>{c.name}</td>
                      <td>
                        {c.ownerName}
                        {c.ownerEmail ? ` · ${c.ownerEmail}` : ""}
                      </td>
                      <td>{c.memberCount}</td>
                      <td>{c.id === 1 ? "Twoje konto" : passwordWhenLabel(c)}</td>
                      <td>
                        {c.id > 1 ? (
                          <button
                            type="button"
                            className="firma-mini"
                            disabled={saving}
                            onClick={async () => {
                              setCompanyError("");
                              setSaving(true);
                              const res = await sendCrmCompanyInvite(c.id);
                              setSaving(false);
                              if (!res.ok) {
                                setCompanyError(res.error || "Nie wysłano maila.");
                                return;
                              }
                              setTeam((prev) => ({ ...prev, companies: res.companies }));
                            }}
                          >
                            Wyślij link
                          </button>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="firma-table-wrap">
        <table className="firma-table">
          <thead>
            <tr>
              <th>Osoba</th>
              <th>E-mail</th>
              <th>Rola</th>
              <th>Status</th>
              {canManage ? <th>Hasło</th> : null}
              {canManage ? <th></th> : null}
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td>{m.name}</td>
                <td>{m.email || "—"}</td>
                <td>{roleLabel(m.role)}</td>
                <td>
                  <span className={m.status === "active" ? "int-pill int-pill--ok" : "int-pill"}>
                    {m.status === "active" ? "Aktywny" : "Wyłączony"}
                  </span>
                </td>
                {canManage ? (
                  <td>{m.role === "owner" ? "—" : passwordWhenLabel(m)}</td>
                ) : null}
                {canManage ? (
                  <td>
                    {m.role === "owner" ? (
                      "—"
                    ) : (
                      <>
                        <button
                          type="button"
                          className="firma-mini"
                          disabled={saving}
                          onClick={async () => {
                            setFormError("");
                            setSaving(true);
                            const res = await sendCrmMemberInvite(m.id);
                            setSaving(false);
                            if (!res.ok) {
                              setFormError(res.error || "Nie wysłano maila.");
                              return;
                            }
                            setTeam((prev) => ({ ...prev, members: res.members }));
                          }}
                        >
                          Wyślij link
                        </button>{" "}
                        <button
                          type="button"
                          className="firma-mini"
                          disabled={saving}
                          onClick={async () => {
                            const next = m.status === "active" ? "disabled" : "active";
                            setSaving(true);
                            const res = await setCrmMemberStatus(m.id, next);
                            setSaving(false);
                            if (!res.ok) {
                              setFormError(res.error || "Nie udało się zmienić statusu.");
                              return;
                            }
                            setTeam((prev) => ({ ...prev, members: res.members }));
                          }}
                        >
                          {m.status === "active" ? "Wyłącz" : "Włącz"}
                        </button>
                      </>
                    )}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canManage ? (
        <section className="firma-add">
          <h2>Dodaj elektryka</h2>
          <p className="int-note">
            Dostaje konto w tej firmie. Widzi tylko kontakty, które sam doda.
            Właściciel widzi całą firmę. Hasło zostaw puste — dostanie maila
            i sam je ustawi (link 7 dni). Nie widzi innych firm.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setFormError("");
              setSaving(true);
              const res = await addCrmElectrician(form);
              setSaving(false);
              if (!res.ok) {
                setFormError(res.error || "Nie udało się dodać.");
                return;
              }
              setTeam((prev) => ({ ...prev, members: res.members }));
              setForm({ name: "", email: "", password: "" });
              if (res.inviteError) {
                setFormError(`Dodano, ale nie wysłano maila: ${res.inviteError}. Kliknij „Wyślij link”.`);
              }
            }}
          >
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Imię i nazwisko"
              required
            />
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="E-mail do logowania"
              required
            />
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="Hasło startowe (opcjonalne — lepiej zostaw puste)"
              minLength={8}
            />
            <button type="submit" disabled={saving}>
              {saving ? "Zapisywanie…" : "Dodaj do firmy"}
            </button>
          </form>
          {formError ? <p className="int-error">{formError}</p> : null}
        </section>
      ) : (
        <p className="int-note">Tylko właściciel dodaje i wyłącza elektryków.</p>
      )}

      <p className="int-note">
        <button
          type="button"
          className="firma-mini"
          onClick={() => {
            setLeadsPageUnlocked(false);
            setLeadsAuthPassword("");
            setLeadsAuthUser(null);
            setCrmSessionToken("");
            setUnlocked(false);
          }}
        >
          Wyloguj
        </button>
      </p>
    </div>
  );
}
