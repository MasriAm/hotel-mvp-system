"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { MaterialIcon } from "@/components/MaterialIcon";
import {
  createPromoCodeAction,
  deletePromoCodeAction,
  togglePromoCodeActiveAction,
  type PromoCodeRow,
} from "@/lib/promo-actions";
import { staffTodayYmd } from "@/lib/date-staff";
import { BTN_PRIMARY_CYAN, INPUT_FIELD } from "@/lib/ui-classes";

function statusBadge(row: PromoCodeRow, today: string): { label: string; className: string } {
  const expired = row.expiry_date < today;
  if (expired) {
    return {
      label: "Expired",
      className:
        "border border-slate-200 bg-slate-50 text-slate-600",
    };
  }
  if (!row.is_active) {
    return {
      label: "Inactive",
      className:
        "border border-amber-200 bg-amber-50 text-amber-800",
    };
  }
  return {
    label: "Active",
    className:
      "border border-emerald-200 bg-emerald-50 text-emerald-800",
  };
}

/**
 * D1 - DESCRIBE: Task 13 promo CRUD with Active/Expired badges and toggle/delete actions.
 * D2 - DECIDE: Server actions revalidate `/admin/settings`; optimistic UI via `router.refresh()`.
 * D3 - DESIGN: Grand Oryx admin — bento table, Material Rounded icons, calm whitespace.
 */
export function PromoCodesAdmin({ initialRows }: { initialRows: PromoCodeRow[] }) {
  const router = useRouter();
  const today = useMemo(() => staffTodayYmd(), []);
  const [pending, startTransition] = useTransition();
  const [code, setCode] = useState("");
  const [pct, setPct] = useState("10");
  const [expiry, setExpiry] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  function refresh() {
    router.refresh();
  }

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-gray-900/5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:p-8">
      <div className="flex flex-wrap items-center gap-2">
        <MaterialIcon name="local_offer" className="!text-xl text-cyan-600" />
        <h2 className="text-lg font-semibold text-gray-900">Promo codes</h2>
      </div>
      <p className="mt-2 text-sm text-gray-500">
        Create public booking discounts. Codes are matched case-insensitively; expiry is evaluated in hotel local dates.
      </p>

      <form
        className="mt-8 grid gap-4 border-t border-gray-100 pt-8 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          setFormError(null);
          startTransition(async () => {
            const r = await createPromoCodeAction({
              code,
              discountPercent: Number(pct),
              expiryDate: expiry,
            });
            if (!r.ok) {
              setFormError(r.message);
              return;
            }
            setCode("");
            setExpiry("");
            refresh();
          });
        }}
      >
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-gray-600" htmlFor="promo-code">
            Code
          </label>
          <input
            id="promo-code"
            className={INPUT_FIELD}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="PROMO2026"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-gray-600" htmlFor="promo-pct">
            Discount %
          </label>
          <input
            id="promo-pct"
            type="number"
            min={0}
            max={100}
            className={INPUT_FIELD}
            value={pct}
            onChange={(e) => setPct(e.target.value)}
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-gray-600" htmlFor="promo-exp">
            Expiry date
          </label>
          <input
            id="promo-exp"
            type="date"
            className={INPUT_FIELD}
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            required
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={pending}
            className={`${BTN_PRIMARY_CYAN} w-full justify-center`}
          >
            {pending ? "Saving…" : "Add code"}
          </button>
        </div>
      </form>
      {formError ? (
        <p className="mt-3 text-sm text-red-600" role="alert">
          {formError}
        </p>
      ) : null}

      <div className="mt-10 overflow-x-auto rounded-xl border border-gray-100 ring-1 ring-gray-900/5">
        <table className="min-w-full text-left text-sm text-gray-800">
          <thead className="bg-gray-50/90">
            <tr>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Code
              </th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                %
              </th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Expires
              </th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Status
              </th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Active
              </th>
              <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {initialRows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm text-gray-500">
                  No promo codes yet.
                </td>
              </tr>
            ) : (
              initialRows.map((row) => {
                const b = statusBadge(row, today);
                return (
                  <tr
                    key={row.id}
                    className="border-b border-gray-50 last:border-b-0"
                  >
                    <td className="px-4 py-3 font-mono font-medium text-gray-900">
                      {row.code}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{row.discount_percent}%</td>
                    <td className="px-4 py-3 tabular-nums text-gray-600">
                      {row.expiry_date}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${b.className}`}
                      >
                        {b.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={pending || row.expiry_date < today}
                        onClick={() => {
                          startTransition(async () => {
                            await togglePromoCodeActiveAction(row.id, !row.is_active);
                            refresh();
                          });
                        }}
                        className="text-sm font-medium text-cyan-700 hover:underline disabled:text-gray-400"
                      >
                        {row.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={pending}
                        className="text-sm font-medium text-rose-600 hover:underline"
                        onClick={() => {
                          if (!confirm("Delete this promo code?")) return;
                          startTransition(async () => {
                            await deletePromoCodeAction(row.id);
                            refresh();
                          });
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
