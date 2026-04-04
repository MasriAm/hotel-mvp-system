"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { updateInvoiceStatusAction } from "@/lib/invoices-actions";
import { paymentStatusPillClass } from "@/lib/invoice-payment-status-styles";
import { MaterialIcon } from "@/components/MaterialIcon";

const OPTIONS = ["Pending", "Paid", "Cancelled", "Failed"] as const;

function normalizeStored(raw: string | null | undefined): string {
  const t = String(raw ?? "").trim();
  if (!t) return "Pending";
  const lower = t.toLowerCase();
  const hit = OPTIONS.find((o) => o.toLowerCase() === lower);
  return hit ?? t;
}

/**
 * D1 - DESCRIBE: Searchable payment-status control for the invoices ledger; updates via `updateInvoiceStatusAction`.
 * D2 - DECIDE: Typing filters the four canonical values; Sonner confirms success without leaving the page.
 * D3 - DESIGN: Grand Oryx — compact, high-contrast row; keeps pill preview for scanability.
 */
export function InvoicePaymentStatusSelect({
  invoiceId,
  currentStatus,
}: {
  invoiceId: string;
  currentStatus: string | null;
}) {
  const [value, setValue] = useState(() => normalizeStored(currentStatus));
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setValue(normalizeStored(currentStatus));
  }, [currentStatus]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [...OPTIONS];
    return OPTIONS.filter((o) => o.toLowerCase().includes(q));
  }, [query]);

  function apply(next: string) {
    if (next === value) {
      setOpen(false);
      setQuery("");
      return;
    }
    startTransition(async () => {
      const r = await updateInvoiceStatusAction(invoiceId, next);
      if (r.ok) {
        setValue(next);
        toast.success("Payment status updated", {
          description: "Grand Oryx — invoice ledger saved.",
        });
      } else {
        toast.error(r.message);
      }
      setOpen(false);
      setQuery("");
    });
  }

  return (
    <div className="relative min-w-[10rem]">
      <button
        type="button"
        disabled={pending}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-gray-800 shadow-sm ring-1 ring-gray-900/5 transition-all hover:border-gray-300"
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className={paymentStatusPillClass(value)}>{value}</span>
        <MaterialIcon name="expand_more" className="!text-xl text-gray-400" />
      </button>
      {open ? (
        <div
          className="absolute left-0 top-full z-50 mt-1 w-full min-w-[12rem] rounded-xl border border-gray-200 bg-white p-2 shadow-[0_16px_40px_rgb(0,0,0,0.12)] ring-1 ring-gray-900/5"
          role="listbox"
        >
          <div className="relative">
            <MaterialIcon
              name="search"
              className="pointer-events-none absolute left-2 top-1/2 !text-lg text-gray-400 -translate-y-1/2"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search status…"
              className="w-full rounded-lg border border-gray-100 bg-gray-50/80 py-2 pl-9 pr-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              autoFocus
            />
          </div>
          <ul className="mt-2 max-h-40 overflow-auto">
            {filtered.map((opt) => (
              <li key={opt}>
                <button
                  type="button"
                  role="option"
                  className="flex w-full rounded-lg px-2 py-2 text-left text-xs font-medium text-gray-800 hover:bg-cyan-50"
                  onClick={() => apply(opt)}
                >
                  {opt}
                </button>
              </li>
            ))}
            {filtered.length === 0 ? (
              <li className="px-2 py-2 text-xs text-gray-500">No match</li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
