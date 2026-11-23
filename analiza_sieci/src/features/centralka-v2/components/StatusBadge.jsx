export function StatusBadge({ tone = "muted", children, title }) {
  return (
    <span className={`cv2-badge cv2-badge--${tone}`} title={title || undefined}>
      {children}
    </span>
  );
}
