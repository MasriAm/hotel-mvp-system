/**
 * D1 - DESCRIBE: Normalizes App Router dynamic segment / search values that may be `string | string[]`.
 * D2 - DECIDE: Prevents bad DB lookups when a param is duplicated in the URL.
 * D3 - DESIGN: Single helper for `[id]` pages and `searchParams`.
 */
export function firstAppParam(
  v: string | string[] | undefined,
): string {
  if (v == null) return "";
  return Array.isArray(v) ? (v[0] ?? "") : v;
}
