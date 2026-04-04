"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { updateInvoiceStatusAction } from "@/lib/invoices-actions";
import { MaterialIcon } from "@/components/MaterialIcon";

const OPTIONS = ["Pending", "Paid", "Cancelled", "Failed"] as const;

function normalizeStored(raw: string | null | undefined): string {
  const t = String(raw ?? "").trim();
  if (!t) return "Pending";
  const lower = t.toLowerCase();
  const hit = OPTIONS.find((o) => o.toLowerCase() === lower);
  return hit ?? "Pending";
}

/**
 * D1 - DESCRIBE: Inline payment-status `<select>` for the invoices ledger; updates via `updateInvoiceStatusAction`.
 * D2 - DECIDE: Native control keeps focus rings accessible; `router.refresh` parent preserves `?curr=` on the URL.
 * D3 - DESIGN: Grand Oryx — compact cyan-accent dropdown, pill preview, Material chevron affordance.
 */
export function InvoicePaymentStatusSelect({
  invoiceId,
  currentStatus,
}: {
  invoiceId: string;
  currentStatus: string | null;
}) {
  const [value, setValue] = useState(() => normalizeStored(currentStatus));
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setValue(normalizeStored(currentStatus));
  }, [currentStatus]);

  function onSelect(next: string) {
    if (next === value) return;
    startTransition(async () => {
      const r = await updateInvoiceStatusAction(invoiceId, next);
      if (r.ok) {
        setValue(next);
        toast.success("Payment Status Updated", {
          description: "Grand Oryx — ledger synchronized.",
        });
      } else {
        toast.error(r.message);
      }
    });
  }

  return (
    <div className="relative min-w-[9.5rem] max-w-[12rem]">
      <label className="sr-only" htmlFor={`inv-pay-${invoiceId}`}>
        Payment status
      </label>
      <div className="relative">
        <select
          id={`inv-pay-${invoiceId}`}
          disabled={pending}
          value={value}
          onChange={(e) => onSelect(e.target.value)}
          className="w-full cursor-pointer appearance-none rounded-xl border border-gray-200 bg-white py-2 pl-2.5 pr-9 text-xs font-semibold text-gray-900 shadow-sm ring-1 ring-gray-900/5 transition-all hover:border-cyan-200 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/25 disabled:opacity-60"
        >
          {OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <MaterialIcon
          name="expand_more"
          className="pointer-events-none absolute right-2 top-1/2 !text-xl -translate-y-1/2 text-gray-400"
          aria-hidden
        />
      </div>
    </div>
  );
}
