export function speakPolish(text) {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !window.speechSynthesis || !text) {
      resolve();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = "pl-PL";
      u.rate = 1;
      const voices = window.speechSynthesis.getVoices() || [];
      const pl = voices.find((v) => String(v.lang || "").toLowerCase().indexOf("pl") === 0);
      if (pl) u.voice = pl;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      window.speechSynthesis.speak(u);
    } catch {
      resolve();
    }
  });
}

export function stopSpeaking() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* ignore */
  }
}

function SpeechCtor() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

/**
 * Hands-free conversation: keep listening, fire onUtterance after a short pause.
 */
export function createVoiceConversation({ onPartial, onUtterance, onStatus, onError }) {
  let alive = false;
  let paused = false;
  let rec = null;
  let buffer = "";
  let silenceTimer = null;
  let restartTimer = null;

  const clearSilence = () => {
    if (silenceTimer) {
      clearTimeout(silenceTimer);
      silenceTimer = null;
    }
  };

  const commit = () => {
    clearSilence();
    const text = String(buffer || "").trim();
    buffer = "";
    onPartial?.("");
    if (!text || !alive) return;
    paused = true;
    stopRec();
    void onUtterance(text);
  };

  const stopRec = () => {
    if (!rec) return;
    try {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.stop();
    } catch {
      /* ignore */
    }
    rec = null;
  };

  const startRec = () => {
    if (!alive || paused) return;
    const Ctor = SpeechCtor();
    if (!Ctor) {
      onError?.("Ta przeglądarka nie umie słuchać w tle. Użyj Chrome albo wpisz w czat.");
      return;
    }
    stopRec();
    rec = new Ctor();
    rec.lang = "pl-PL";
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      if (!alive || paused) return;
      let interim = "";
      let finals = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const row = ev.results[i];
        const piece = String(row?.[0]?.transcript || "").trim();
        if (!piece) continue;
        if (row.isFinal) finals += (finals ? " " : "") + piece;
        else interim += (interim ? " " : "") + piece;
      }
      if (finals) {
        buffer = `${buffer} ${finals}`.trim();
      }
      const shown = `${buffer} ${interim}`.trim();
      if (shown) onPartial?.(shown);
      if (finals || interim) {
        clearSilence();
        silenceTimer = setTimeout(commit, 900);
      }
    };
    rec.onerror = (ev) => {
      const code = String(ev?.error || "");
      if (code === "aborted" || code === "no-speech") return;
      if (code === "not-allowed") {
        onError?.("Brak dostępu do mikrofonu.");
        alive = false;
        return;
      }
      onError?.(code === "network" ? "Rozpoznawanie mowy: błąd sieci." : `Rozpoznawanie mowy: ${code}`);
    };
    rec.onend = () => {
      rec = null;
      if (!alive || paused) return;
      restartTimer = setTimeout(() => {
        restartTimer = null;
        startRec();
      }, 180);
    };
    try {
      rec.start();
      onStatus?.("Słucham — mów normalnie.");
    } catch {
      restartTimer = setTimeout(() => {
        restartTimer = null;
        startRec();
      }, 280);
    }
  };

  return {
    supported: !!SpeechCtor(),
    start() {
      alive = true;
      paused = false;
      buffer = "";
      onPartial?.("");
      startRec();
    },
    pause() {
      paused = true;
      clearSilence();
      stopRec();
    },
    resume() {
      if (!alive) return;
      paused = false;
      buffer = "";
      startRec();
    },
    stop() {
      alive = false;
      paused = true;
      buffer = "";
      clearSilence();
      if (restartTimer) {
        clearTimeout(restartTimer);
        restartTimer = null;
      }
      stopRec();
      stopSpeaking();
      onPartial?.("");
      onStatus?.("");
    },
    get active() {
      return alive;
    },
  };
}
