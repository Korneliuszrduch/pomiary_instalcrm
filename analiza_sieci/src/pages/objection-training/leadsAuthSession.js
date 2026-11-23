/** Shared Leads unlock password for Centralka / training API headers. */

const LEADS_PASSWORD_SESSION_KEY = "leads-auth-password";
/** Survives same-origin navigation / mobile tab restore when sessionStorage is empty. */
const LEADS_PASSWORD_LOCAL_KEY = "leads-auth-password-local";
const CRM_USER_KEY = "crm-auth-user";
const CRM_SESSION_KEY = "crm-auth-session";

/** Both keys: Leads historically used leads-page-unlocked; Centralka used leadsUnlocked. */
export const LEADS_UNLOCK_KEYS = ["leads-page-unlocked", "leadsUnlocked"];

export function hasCrmAccessSecret() {
  return Boolean(getLeadsAuthPassword() || getCrmSessionToken());
}

export function isLeadsPageUnlocked() {
  try {
    return LEADS_UNLOCK_KEYS.some((k) => localStorage.getItem(k) === "1");
  } catch {
    return false;
  }
}

export function setLeadsPageUnlocked(on) {
  try {
    for (const k of LEADS_UNLOCK_KEYS) {
      if (on) localStorage.setItem(k, "1");
      else localStorage.removeItem(k);
    }
  } catch {
    /* ignore */
  }
}

export function getLeadsAuthPassword() {
  try {
    const fromSession = String(sessionStorage.getItem(LEADS_PASSWORD_SESSION_KEY) || "");
    if (fromSession) return fromSession;
    return String(localStorage.getItem(LEADS_PASSWORD_LOCAL_KEY) || "");
  } catch {
    return "";
  }
}

export function setLeadsAuthPassword(password) {
  try {
    const p = password ? String(password) : "";
    if (p) {
      sessionStorage.setItem(LEADS_PASSWORD_SESSION_KEY, p);
      localStorage.setItem(LEADS_PASSWORD_LOCAL_KEY, p);
    } else {
      sessionStorage.removeItem(LEADS_PASSWORD_SESSION_KEY);
      localStorage.removeItem(LEADS_PASSWORD_LOCAL_KEY);
    }
  } catch {
    /* ignore */
  }
}

export function getLeadsAuthUser() {
  try {
    const raw = String(localStorage.getItem(CRM_USER_KEY) || "");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const id = Number(parsed.id);
    if (!Number.isFinite(id) || id < 1) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getCrmSessionToken() {
  try {
    return String(localStorage.getItem(CRM_SESSION_KEY) || "");
  } catch {
    return "";
  }
}

export function setCrmSessionToken(token) {
  try {
    const t = token ? String(token) : "";
    if (t) localStorage.setItem(CRM_SESSION_KEY, t);
    else localStorage.removeItem(CRM_SESSION_KEY);
  } catch {
    /* ignore */
  }
}

export function applyCrmLoginResult(result, password) {
  if (result?.user) setLeadsAuthUser(result.user);
  if (result?.sessionToken) setCrmSessionToken(result.sessionToken);
  if (result?.authMode === "user_password") {
    setLeadsAuthPassword("");
  } else if (password) {
    setLeadsAuthPassword(password);
  }
  setLeadsPageUnlocked(true);
}

export function setLeadsAuthUser(user) {
  try {
    if (user && typeof user === "object" && Number(user.id) > 0) {
      localStorage.setItem(CRM_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(CRM_USER_KEY);
    }
  } catch {
    /* ignore */
  }
}

/** Re-hydrate sessionStorage from localStorage after unlock-only restore. */
export function syncLeadsAuthPasswordFromStorage() {
  try {
    const session = String(sessionStorage.getItem(LEADS_PASSWORD_SESSION_KEY) || "");
    if (session) return session;
    const local = String(localStorage.getItem(LEADS_PASSWORD_LOCAL_KEY) || "");
    if (local) {
      sessionStorage.setItem(LEADS_PASSWORD_SESSION_KEY, local);
      return local;
    }
  } catch {
    /* ignore */
  }
  return "";
}
