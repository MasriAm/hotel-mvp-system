"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "./auth";
import { localToUsd } from "./currency-utils";
import { getSupabaseServer } from "./supabase-server";
import { buildInvoicePdfHtml } from "./invoice-pdf-html";
import {
  getBillingExportRows,
  getInvoiceBillingDetailById,
} from "./invoices-billing-queries";
import { rowsToCsvString } from "./csv-export";

/**
 * D1 - DESCRIBE: Sanitizes guest name segments for safe use in PDF filenames across OS filesystem rules.
 * D2 - DECIDE: Arabic or special characters in names must not break downloads or confuse shells.
 * D3 - DESIGN: Collapses non-alphanumeric runs to a single underscore; caps length for FAT-friendly names.
 */
function sanitizeFilenamePart(raw: string): string {
  const t = raw.trim().replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "");
  return t.slice(0, 48) || "guest";
}

/**
 * D1 - DESCRIBE: Headless Chromium renders the billing HTML template to a non-editable PDF buffer for staff download.
 * D2 - DECIDE: `setContent` avoids auth cookies on a live URL; same data as the view page guarantees parity with the UI.
 * D3 - DESIGN: Dynamic `import('puppeteer')`; `--no-sandbox` for typical serverless/docker hosts; returns base64 for the client blob.
 */
export async function generateInvoicePdfAction(
  invoiceId: string,
): Promise<
  | { ok: true; base64: string; filename: string }
  | { ok: false; message: string }
> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, message: "Unauthorized." };
  }

  const id = invoiceId.trim();
  if (!id) {
    return { ok: false, message: "Missing invoice id." };
  }

  const detail = await getInvoiceBillingDetailById(id);
  if (!detail) {
    return { ok: false, message: "Invoice not found." };
  }

  const html = buildInvoicePdfHtml(detail);

  try {
    const puppeteer = await import("puppeteer");
    const browser = await puppeteer.default.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const buf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "12mm", bottom: "12mm", left: "12mm", right: "12mm" },
    });
    await browser.close();

    const base64 = Buffer.from(buf).toString("base64");
    const dateStamp = new Date().toISOString().slice(0, 10);
    const guestPart = sanitizeFilenamePart(detail.guestName);
    const filename = `invoice_${guestPart}_${dateStamp}.pdf`;
    return { ok: true, base64, filename };
  } catch (e) {
    console.error("generateInvoicePdfAction: puppeteer failed", e);
    return {
      ok: false,
      message:
        e instanceof Error
          ? e.message
          : "PDF generation failed. Ensure Puppeteer/Chromium is available on the server.",
    };
  }
}

/**
 * D1 - DESCRIBE: Serializes all pending or paid invoices with stay, room, folio, tax, and payment columns for finance systems.
 * D2 - DECIDE: Server-side aggregation matches Supabase truth; staff cannot tamper with row data before export.
 * D3 - DESIGN: UTF-8 CSV via `rowsToCsvString`; filename uses `billing_data_[ISO date].csv`; gated by `requireAdmin`.
 */
const PAYMENT_STATUS_LABELS = new Map<string, string>([
  ["pending", "Pending"],
  ["paid", "Paid"],
  ["cancelled", "Cancelled"],
  ["failed", "Failed"],
]);

/**
 * D1 - DESCRIBE: Updates `invoices.payment_status` from the staff ledger without opening the receipt.
 * D2 - DECIDE: Normalized lowercase input maps to Title Case values stored in Supabase for CSV and pill styling.
 * D3 - DESIGN: `requireAdmin`; `revalidatePath('/invoices')`; rejects unknown statuses.
 */
export async function updateInvoiceStatusAction(
  invoiceId: string,
  statusRaw: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, message: "Unauthorized." };
  }

  const id = invoiceId.trim();
  if (!id) {
    return { ok: false, message: "Missing invoice id." };
  }

  const key = statusRaw.trim().toLowerCase();
  const label = PAYMENT_STATUS_LABELS.get(key);
  if (!label) {
    return { ok: false, message: "Invalid payment status." };
  }

  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("invoices")
    .update({ payment_status: label })
    .eq("id", id);

  if (error) {
    console.error("updateInvoiceStatusAction: update failed", error);
    return { ok: false, message: "Could not update payment status." };
  }

  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  revalidatePath("/billing");
  revalidatePath(`/billing/invoice/${id}`);
  revalidatePath(`/invoices/${id}`);
  return { ok: true };
}

export async function exportBillingDataCsvAction(): Promise<
  | { ok: true; csv: string; filename: string }
  | { ok: false; message: string }
> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, message: "Unauthorized." };
  }

  try {
    const rows = await getBillingExportRows();
    const headers = [
      "invoice_id",
      "guest_full_name",
      "guest_email",
      "check_in",
      "check_out",
      "room_number",
      "total_room_charges",
      "service_charges",
      "subtotal",
      "tax_15",
      "grand_total_local_aed",
      "grand_total_usd",
      "payment_status",
    ];
    const data = rows.map((r) => {
      const gt = Number(r.grand_total);
      return [
        r.invoice_id,
        r.guest_full_name,
        r.guest_email,
        r.check_in,
        r.check_out,
        r.room_number,
        r.total_room_charges,
        r.service_charges,
        r.subtotal,
        r.tax_15,
        Number.isFinite(gt) ? gt : "",
        Number.isFinite(gt) ? Math.round(localToUsd(gt) * 100) / 100 : "",
        r.payment_status,
      ];
    });
    const csv = rowsToCsvString(headers, data);
    const stamp = new Date().toISOString().slice(0, 10);
    const filename = `billing_data_${stamp}.csv`;
    return { ok: true, csv, filename };
  } catch (e) {
    console.error("exportBillingDataCsvAction: failed", e);
    return {
      ok: false,
      message:
        e instanceof Error ? e.message : "Could not export billing data.",
    };
  }
}
