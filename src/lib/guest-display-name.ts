/**
 * D1 - DESCRIBE: Short label for cards (e.g. "Mr Masri" from "Mr Ahmed Al-Masri") for dense staff UI.
 * D2 - DECIDE: Honors common English honorifics + hyphenated family names (last segment after final hyphen).
 * D3 - DESIGN: Safe on empty strings; never throws.
 */
export function guestShortName(fullName: string | null | undefined): string {
  const raw = String(fullName ?? "").trim();
  if (!raw) return "";

  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";

  const titles = new Set([
    "mr",
    "mrs",
    "ms",
    "miss",
    "dr",
    "prof",
  ]);

  const firstToken = parts[0].replace(/\./g, "").toLowerCase();
  const lastPart = parts[parts.length - 1] ?? raw;
  const family =
    lastPart.includes("-") && lastPart.split("-").length > 1
      ? (lastPart.split("-").pop() ?? lastPart)
      : lastPart;

  if (titles.has(firstToken) && parts.length >= 2) {
    return `${parts[0]} ${family}`;
  }

  return family;
}
