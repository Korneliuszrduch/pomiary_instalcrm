import React, { memo, useEffect, useRef, useState } from "react";

/**
 * Komentarz na karcie leada — lokalny state w memoizowanym komponencie,
 * żeby dyktowanie / wpisywanie nie przerysowywało całej LeadsPage.
 * Rodzic dostaje draft dopiero na blur / unmount; na żywo aktualizowany jest tylko ref.
 */
function ContactCardCommentsField({
  contactSid,
  baselineValue = "",
  draftValuesRef,
  onDraftCommit,
  placeholder = "Dodaj komentarz...",
  rows = 4,
}) {
  const sid = String(contactSid ?? "");
  const baseline = baselineValue ?? "";
  const [value, setValue] = useState(baseline);
  const valueRef = useRef(baseline);
  const baselineSnapshotRef = useRef(baseline);
  const onDraftCommitRef = useRef(onDraftCommit);
  onDraftCommitRef.current = onDraftCommit;

  const writeRef = (next) => {
    if (!(draftValuesRef?.current instanceof Map)) return;
    if (next === baselineSnapshotRef.current) draftValuesRef.current.delete(sid);
    else draftValuesRef.current.set(sid, next);
  };

  const flushCommit = (nextValue) => {
    const v = nextValue ?? valueRef.current;
    writeRef(v);
    onDraftCommitRef.current?.(sid, v, baselineSnapshotRef.current);
  };

  useEffect(() => {
    baselineSnapshotRef.current = baseline;
    valueRef.current = baseline;
    setValue(baseline);
  }, [sid, baseline]);

  useEffect(() => {
    return () => {
      flushCommit(valueRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- flush latest on unmount / sid change
  }, [sid]);

  const handleChange = (e) => {
    const next = e.target.value;
    valueRef.current = next;
    setValue(next);
    writeRef(next);
  };

  const handleBlur = () => {
    flushCommit(valueRef.current);
  };

  return (
    <div className="contact-card-comments">
      <label>Komentarz</label>
      <textarea
        name="comments"
        value={value}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        rows={rows}
        autoComplete="off"
        enterKeyHint="done"
      />
    </div>
  );
}

export default memo(ContactCardCommentsField);
