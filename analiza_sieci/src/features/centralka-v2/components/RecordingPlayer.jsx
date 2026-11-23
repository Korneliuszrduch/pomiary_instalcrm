import { directionLabel, formatDateTime, formatDuration } from "../model/labels.js";

export function RecordingPlayer({ item, callMeta }) {
  const url = item?.sourceUrl || item?.recordingUrl || "";
  const duration = item?.durationSeconds ?? callMeta?.durationSeconds;
  const ts = item?.timestamp || callMeta?.timestamp;
  const dir = item?.direction || callMeta?.direction;

  return (
    <div className="cv2-recording">
      <dl className="cv2-dl">
        <div>
          <dt>Data</dt>
          <dd>{formatDateTime(ts)}</dd>
        </div>
        <div>
          <dt>Kierunek</dt>
          <dd>{directionLabel(dir)}</dd>
        </div>
        <div>
          <dt>Długość</dt>
          <dd>{formatDuration(duration)}</dd>
        </div>
      </dl>
      {url && /^https?:\/\//i.test(url) ? (
        <div className="cv2-player-box">
          <audio controls preload="none" src={url} aria-label="Odtwarzacz nagrania">
            Twoja przeglądarka nie obsługuje odtwarzacza audio.
          </audio>
          <p>
            <a href={url} download className="cv2-link">
              Pobierz nagranie
            </a>
          </p>
        </div>
      ) : (
        <p className="cv2-muted" role="status">
          Nagranie nie jest obecnie dostępne do odtworzenia. Możesz nadal wykonać transkrypcję, jeśli
          nagranie istnieje w centrali.
        </p>
      )}
    </div>
  );
}
