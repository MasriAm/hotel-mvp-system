/**
 * D1 - DESCRIBE: Central Tailwind class strings for the staff + guest “bento” shell, inputs, tables, and primary CTAs.
 * D2 - DECIDE: One import surface keeps the teal/cyan brand, white cards, and gray-50 canvas aligned across routes without a heavy component tree.
 * D3 - DESIGN: Cards use `ring-gray-900/5` and soft shadow; inputs use `bg-gray-50` + `border-gray-100`; primaries favor `cyan-600` or `emerald-500` per action semantics.
 */
export const CARD_SHELL =
  "rounded-2xl border border-gray-100 bg-white ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]";

export const PAGE_SECTION_TITLE =
  "text-xs font-semibold uppercase tracking-wider text-gray-400";

export const INPUT_FIELD =
  "w-full rounded-lg border border-gray-100 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 outline-none transition-all placeholder:text-gray-400 focus:border-cyan-200 focus:bg-white focus:ring-2 focus:ring-cyan-600/25";

export const TABLE_HEADER_ROW = "bg-gray-50";

export const TABLE_HEADER_TH =
  "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-400";

export const TABLE_BODY_ROW =
  "border-b border-gray-100 transition-colors hover:bg-gray-50/80";

export const BTN_PRIMARY_CYAN =
  "inline-flex items-center justify-center rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-cyan-700 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2 disabled:opacity-50";

export const BTN_PRIMARY_EMERALD =
  "inline-flex items-center justify-center rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-emerald-600 active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-50";

/** Row-level table actions (compact pills). */
export const ACTION_BASE =
  "inline-flex items-center justify-center rounded-xl px-3 py-1.5 text-xs font-medium transition-all duration-200 active:scale-[0.98]";

export const ACTION_RESOLVE = `${ACTION_BASE} bg-emerald-500 text-white shadow-sm hover:bg-emerald-600`;
export const ACTION_EDIT = `${ACTION_BASE} border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100`;
export const ACTION_DELETE = `${ACTION_BASE} border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100`;
export const ACTION_LOG = `${ACTION_BASE} border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100`;
export const ACTION_CANCEL = ACTION_DELETE;
