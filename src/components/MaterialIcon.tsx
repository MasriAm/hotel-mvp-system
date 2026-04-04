/**
 * D1 - DESCRIBE: Thin wrapper around Google’s Material Icons Round webfont for consistent iconography app-wide.
 * D2 - DECIDE: Icon names are passed as strings to avoid bundling a second icon package; stylesheet is loaded in `layout.tsx`.
 * D3 - DESIGN: `material-icons-round` class + optional size/color via `className`; `aria-hidden` unless `label` sets accessible name.
 */
export function MaterialIcon({
  name,
  className,
  "aria-label": ariaLabel,
}: {
  name: string;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <span
      className={`material-icons-round select-none leading-none ${className ?? ""}`}
      aria-hidden={ariaLabel ? undefined : true}
      aria-label={ariaLabel}
    >
      {name}
    </span>
  );
}
