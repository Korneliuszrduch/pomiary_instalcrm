import { useRef, useEffect, useCallback } from "react";

export function isHtmlContent(s) {
  return /<[a-z][\s\S]*>/i.test(String(s || ""));
}

/** Plain text → HTML do edytora (zachowuje istniejący HTML bez zmian). */
export function plainTextToComposeHtml(text) {
  const s = String(text || "");
  if (!s) return "";
  if (isHtmlContent(s)) return s;
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");
}

/**
 * Edytor treści maila (contentEditable) — podgląd HTML jak w kliencie poczty, z prostym paskiem narzędzi.
 */
export default function MailComposeEditor({ value, onChange, placeholder = "Napisz wiadomość…", className = "" }) {
  const ref = useRef(null);
  const skipExternalSync = useRef(false);

  useEffect(() => {
    if (!ref.current) return;
    if (skipExternalSync.current) {
      skipExternalSync.current = false;
      return;
    }
    const nextHtml = plainTextToComposeHtml(value);
    if (ref.current.innerHTML !== nextHtml) {
      ref.current.innerHTML = nextHtml;
    }
  }, [value]);

  const emitChange = useCallback(() => {
    if (!ref.current) return;
    skipExternalSync.current = true;
    onChange(ref.current.innerHTML);
  }, [onChange]);

  const exec = (cmd, val = null) => {
    ref.current?.focus();
    document.execCommand(cmd, false, val);
    emitChange();
  };

  const addLink = () => {
    const url = window.prompt("Adres linku (URL):", "https://");
    if (url === null) return;
    ref.current?.focus();
    if (!String(url).trim()) {
      document.execCommand("unlink");
    } else {
      document.execCommand("createLink", false, String(url).trim());
    }
    emitChange();
  };

  return (
    <div className={`mail-compose-editor-wrap ${className}`.trim()}>
      <div className="mail-compose-editor-toolbar" role="toolbar" aria-label="Formatowanie wiadomości">
        <button type="button" className="mail-compose-editor-tool" title="Pogrubienie" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("bold")}>
          <b>B</b>
        </button>
        <button type="button" className="mail-compose-editor-tool" title="Kursywa" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("italic")}>
          <i>I</i>
        </button>
        <button type="button" className="mail-compose-editor-tool" title="Podkreślenie" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("underline")}>
          <u>U</u>
        </button>
        <button type="button" className="mail-compose-editor-tool" title="Przekreślenie" onMouseDown={(e) => e.preventDefault()} onClick={() => exec("strikeThrough")}>
          <s>S</s>
        </button>
        <button type="button" className="mail-compose-editor-tool" title="Wstaw lub edytuj link" onMouseDown={(e) => e.preventDefault()} onClick={addLink}>
          Link
        </button>
      </div>
      <div
        ref={ref}
        className="mail-compose-editor js-compose-body"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        data-placeholder={placeholder}
        onInput={emitChange}
        onBlur={emitChange}
      />
    </div>
  );
}
