import { useCallback, useEffect, useRef, useState } from "react";
import { transcribeTrainingAudio } from "./trainingApi.js";

const MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
];

export function pickRecorderMime() {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return "";
  }
  return MIME_CANDIDATES.find((t) => MediaRecorder.isTypeSupported(t)) || "";
}

export function recorderFileName(mime) {
  const t = String(mime || "");
  if (t.includes("mp4")) return "clip.m4a";
  if (t.includes("ogg")) return "clip.ogg";
  if (t.includes("mpeg") || t.includes("mp3")) return "clip.mp3";
  return "clip.webm";
}

export function appendSpokenText(current, spoken) {
  const base = String(current ?? "");
  const add = String(spoken ?? "").replace(/\s+/g, " ").trim();
  if (!add) return base;
  const trimmedEnd = base.replace(/\s+$/, "");
  if (!trimmedEnd) return add;
  if (/^[.,!?;:]/.test(add)) return `${trimmedEnd}${add}`;
  return `${trimmedEnd} ${add}`;
}

function stopStream(stream) {
  if (!stream) return;
  stream.getTracks().forEach((t) => {
    try {
      t.stop();
    } catch {
      /* already stopped */
    }
  });
}

export function useSpeechDictation(setDraft, { disabled = false } = {}) {
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speechError, setSpeechError] = useState("");
  const recRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const snapshotRef = useRef("");
  const mimeRef = useRef("");
  const aliveRef = useRef(true);

  const supported =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof MediaRecorder !== "undefined";

  const cleanupRecorder = useCallback(() => {
    const rec = recRef.current;
    recRef.current = null;
    if (rec && rec.state !== "inactive") {
      try {
        rec.stop();
      } catch {
        /* already stopped */
      }
    }
    stopStream(streamRef.current);
    streamRef.current = null;
    setListening(false);
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      cleanupRecorder();
    };
  }, [cleanupRecorder]);

  const transcribeBlob = useCallback(
    async (blob) => {
      if (!aliveRef.current) return;
      if (!blob || blob.size < 200) {
        setSpeechError("Nagranie jest za krótkie. Przytrzymaj mikrofon dłużej.");
        return;
      }
      setTranscribing(true);
      setSpeechError("");
      try {
        const spoken = await transcribeTrainingAudio(blob, recorderFileName(mimeRef.current));
        if (!aliveRef.current) return;
        if (!spoken) {
          setSpeechError("Nie usłyszałem mowy. Spróbuj jeszcze raz.");
          return;
        }
        setDraft((prev) => appendSpokenText(snapshotRef.current || prev, spoken));
      } catch (err) {
        if (!aliveRef.current) return;
        setSpeechError(err?.message || "Nie udało się rozpoznać mowy.");
      } finally {
        if (aliveRef.current) setTranscribing(false);
      }
    },
    [setDraft]
  );

  const stop = useCallback(() => {
    const rec = recRef.current;
    if (!rec) {
      cleanupRecorder();
      return;
    }
    if (rec.state === "inactive") {
      cleanupRecorder();
      return;
    }
    try {
      rec.stop();
    } catch {
      cleanupRecorder();
    }
  }, [cleanupRecorder]);

  const toggle = useCallback(
    async (currentDraft = "") => {
      if (disabled || transcribing) return;
      if (recRef.current) {
        stop();
        return;
      }
      if (!supported) {
        setSpeechError("Przeglądarka nie obsługuje nagrywania z mikrofonu.");
        return;
      }
      setSpeechError("");
      snapshotRef.current = String(currentDraft ?? "");
      chunksRef.current = [];
      const mime = pickRecorderMime();
      mimeRef.current = mime;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        if (!aliveRef.current) {
          stopStream(stream);
          return;
        }
        streamRef.current = stream;
        const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        mimeRef.current = rec.mimeType || mime;
        recRef.current = rec;
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
        };
        rec.onerror = () => {
          setSpeechError("Błąd nagrywania.");
          cleanupRecorder();
        };
        rec.onstop = () => {
          const parts = chunksRef.current;
          chunksRef.current = [];
          const type = mimeRef.current || "audio/webm";
          const blob = parts.length ? new Blob(parts, { type }) : null;
          stopStream(streamRef.current);
          streamRef.current = null;
          recRef.current = null;
          setListening(false);
          transcribeBlob(blob);
        };
        rec.start();
        setListening(true);
      } catch (err) {
        const name = String(err?.name || "");
        if (name === "NotAllowedError" || name === "SecurityError") {
          setSpeechError("Brak dostępu do mikrofonu.");
        } else {
          setSpeechError("Nie udało się uruchomić mikrofonu.");
        }
        cleanupRecorder();
      }
    },
    [cleanupRecorder, disabled, stop, supported, transcribeBlob, transcribing]
  );

  return { supported, listening, transcribing, speechError, toggle, stop };
}
