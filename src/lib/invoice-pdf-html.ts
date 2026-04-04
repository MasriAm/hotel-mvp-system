import { formatDualGrandTotal } from "./currency-utils";
import type { InvoiceBillingDetail } from "./invoices-billing-queries";

/**
 * D1 - DESCRIBE: Escapes text for safe insertion into a static HTML document used by Puppeteer PDF rendering.
 * D2 - DECIDE: Guest names and notes can contain ampersands; unescaped HTML would break layout or XSS surface.
 * D3 - DESIGN: Minimal entity set for text nodes; amounts formatted server-side before escape.
 */
function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmtMoney(n: number): string {
  return `AED ${n.toFixed(2)}`;
}

/**
 * D1 - DESCRIBE: Builds a self-contained HTML document mirroring the billing invoice view for high-fidelity `page.pdf()` output.
 * D2 - DECIDE: Inline CSS avoids Tailwind build in headless Chrome; teal accent matches the staff billing surface.
 * D3 - DESIGN: A4-friendly margins; print background colors; table + summary card structure aligned with `InvoiceBillingDetail`.
 */
export function buildInvoicePdfHtml(data: InvoiceBillingDetail): string {
  const issued =
    data.issuedAt != null
      ? new Date(data.issuedAt).toLocaleString()
      : "—";

  const rowsHtml = data.lineItems
    .map(
      (line) => `
    <tr>
      <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#374151;">${line.rowNum}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:12px;color:#111827;">${esc(line.description)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:12px;text-align:right;color:#374151;">${line.qty}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:12px;text-align:right;color:#374151;">${fmtMoney(line.unitPrice)}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-size:12px;text-align:right;font-weight:600;color:#111827;">${fmtMoney(line.total)}</td>
    </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>Invoice ${esc(data.invoiceNumberDisplay)}</title>
</head>
<body style="margin:0;font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f8fafc;color:#0f172a;">
  <div style="max-width:720px;margin:0 auto;padding:32px 24px 48px;">
    <div style="position:relative;background:linear-gradient(135deg,#0d9488 0%,#0f766e 100%);border-radius:16px;padding:28px 24px 32px;color:#fff;box-shadow:0 10px 40px rgba(15,118,110,0.25);">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;">
        <div style="display:flex;gap:14px;align-items:flex-start;">
          <div style="width:56px;height:56px;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;color:#0f766e;font-weight:800;font-size:18px;box-shadow:0 4px 14px rgba(0,0,0,0.12);">GO</div>
          <div>
            <div style="font-size:11px;font-weight:600;letter-spacing:0.2em;text-transform:uppercase;opacity:0.9;">Billing</div>
            <div style="font-size:20px;font-weight:700;margin-top:4px;">${esc(data.hotelName)}</div>
            <div style="font-size:11px;opacity:0.9;margin-top:4px;">${esc(data.hotelWebsite)} · ${esc(data.hotelPhone)}</div>
          </div>
        </div>
        <div style="background:rgba(255,255,255,0.95);color:#0f766e;padding:8px 14px;border-radius:999px;font-size:13px;font-weight:700;">${esc(data.invoiceNumberDisplay)}</div>
      </div>
      <p style="margin:16px 0 0;font-size:11px;opacity:0.85;line-height:1.5;">${esc(data.hotelAddressLine1)}<br/>${esc(data.hotelAddressLine2)}</p>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:24px;">
      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:16px;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
        <div style="font-size:10px;font-weight:700;letter-spacing:0.06em;color:#0d9488;text-transform:uppercase;">Bill from</div>
        <div style="font-size:13px;font-weight:700;margin-top:8px;color:#111827;">${esc(data.hotelName)}</div>
        <p style="margin:8px 0 0;font-size:11px;color:#64748b;line-height:1.6;">${esc(data.hotelAddressLine1)}<br/>${esc(data.hotelAddressLine2)}<br/>${esc(data.hotelEmail)}</p>
      </div>
      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:16px;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
        <div style="font-size:10px;font-weight:700;letter-spacing:0.06em;color:#0d9488;text-transform:uppercase;">Bill to</div>
        <div style="font-size:13px;font-weight:700;margin-top:8px;color:#111827;">${esc(data.guestName)}</div>
        <p style="margin:8px 0 0;font-size:11px;color:#64748b;line-height:1.6;">
          ${esc(data.guestEmail)}<br/>
          ${esc(data.guestPhone)}<br/>
          ${data.guestIdDocument ? `ID: ${esc(data.guestIdDocument)}<br/>` : ""}
          ${esc(data.guestCityCountry)}
        </p>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px;font-size:11px;color:#64748b;">
      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px 16px;">
        <strong style="color:#0f172a;">Issued:</strong> ${esc(issued)}
      </div>
      <div style="background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px 16px;">
        <strong style="color:#0f172a;">Stay:</strong> ${esc(data.checkInFormatted)} → ${esc(data.checkOutFormatted)} · Room ${esc(data.roomNumber)}
      </div>
    </div>

    <div style="margin-top:20px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
      <table style="width:100%;border-collapse:collapse;">
        <thead>
          <tr style="background:#f0fdfa;">
            <th style="text-align:left;padding:10px 12px;font-size:10px;font-weight:700;color:#0f766e;text-transform:uppercase;letter-spacing:0.04em;">#</th>
            <th style="text-align:left;padding:10px 12px;font-size:10px;font-weight:700;color:#0f766e;text-transform:uppercase;">Description</th>
            <th style="text-align:right;padding:10px 12px;font-size:10px;font-weight:700;color:#0f766e;text-transform:uppercase;">Qty</th>
            <th style="text-align:right;padding:10px 12px;font-size:10px;font-weight:700;color:#0f766e;text-transform:uppercase;">Unit</th>
            <th style="text-align:right;padding:10px 12px;font-size:10px;font-weight:700;color:#0f766e;text-transform:uppercase;">Total</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>

    <div style="display:flex;justify-content:flex-end;margin-top:20px;">
      <div style="width:280px;background:linear-gradient(135deg,#0d9488 0%,#0f766e 100%);border-radius:16px;padding:20px 22px;color:#fff;">
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:8px;"><span>Subtotal</span><span>${fmtMoney(data.subtotal)}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:12px;opacity:0.95;"><span>Tax (${data.taxPercent}%)</span><span>${fmtMoney(data.taxAmount)}</span></div>
        <div style="border-top:1px solid rgba(255,255,255,0.25);padding-top:12px;display:flex;flex-direction:column;align-items:flex-end;gap:6px;">
          <span style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;align-self:flex-start;">Grand total</span>
          <span style="font-size:15px;font-weight:800;text-align:right;line-height:1.35;">${esc(formatDualGrandTotal(data.grandTotal))}</span>
        </div>
      </div>
    </div>

    <div style="margin-top:24px;padding:16px 18px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;border-left:4px solid #0d9488;">
      <div style="font-size:10px;font-weight:700;letter-spacing:0.08em;color:#0d9488;text-transform:uppercase;">Notes</div>
      <p style="margin:8px 0 0;font-size:11px;color:#475569;line-height:1.65;">${esc(data.notes)}</p>
    </div>

    <p style="margin-top:28px;font-size:9px;color:#94a3b8;text-align:center;">${esc(data.hotelName)} · ${esc(data.hotelWebsite)} · ${esc(data.hotelPhone)}</p>
  </div>
</body>
</html>`;
}
