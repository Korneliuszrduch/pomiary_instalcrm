export async function getJSON(url, options = null) {
  const signal = options && options.signal ? options.signal : undefined;
  const extraHeaders = options && options.headers ? options.headers : {};
  const res = await fetch(url, {
    headers: { Accept: "application/json", ...extraHeaders },
    cache: "no-store",
    signal,
  });

  const text = await res.text(); // czytamy jako tekst (może być HTML)
  if (!res.ok) {
    try {
      const errJson = JSON.parse(text);
      if (errJson?.error) {
        throw new Error(String(errJson.error));
      }
    } catch (parseErr) {
      if (parseErr instanceof Error && parseErr.message && !parseErr.message.startsWith("Unexpected")) {
        throw parseErr;
      }
    }
    throw new Error(`HTTP ${res.status} – sprawdź PHP na serwerze (folder /php/energy/)`);
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Response is not valid JSON (first 200 chars):\n${text.slice(0, 200)}`);
  }
}
