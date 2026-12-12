import { createHmac } from "node:crypto";
import { listRecords, signedInEmail } from "../../../account/data";
import { isAdminEmail } from "../../../admin/data";

const message = (text: string, status: number) => new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

// Invoice files stay private in Drive; a signed-in customer gets only their own, and a manager gets any.
export async function GET(request: Request) {
  const email = await signedInEmail();
  if (!email) return message("כדי לצפות בחשבונית יש להתחבר לאזור האישי.", 401);
  const number = new URL(request.url).searchParams.get("number") ?? "";
  const endpoint = process.env.ERP_API_URL;
  if (!/^[\w-]{3,80}$/.test(number)) return message("החשבונית לא נמצאה.", 404);
  if (!endpoint) return message("החשבונית אינה זמינה כרגע. נסו שוב בעוד רגע.", 502);
  try {
    const [customers, invoices] = await Promise.all([listRecords("Customers"), listRecords("Invoices")]);
    const customerIds = new Set(customers.filter((record) => String(record.fields?.Email ?? "").trim().toLowerCase() === email).map((record) => String(record.fields?.CustomerId ?? "")).filter(Boolean));
    const admin = isAdminEmail(email);
    const invoice = invoices.find((record) => record.fields?.InvoiceNumber === number && (admin || customerIds.has(String(record.fields?.CustomerId ?? ""))));
    const pdfUrl = String(invoice?.fields?.PdfUrl ?? "");
    const fileId = pdfUrl.match(/^https:\/\/drive\.google\.com\/(?:file\/d\/|(?:uc|open)\?(?:.*&)?id=)([\w-]{20,80})/)?.[1];
    if (!invoice || invoice.fields?.Status !== "Generated" || !fileId) return message("החשבונית לא נמצאה.", 404);

    // The WF15 webhook path is derived from the secret WF13 path, so it needs no setting of its own.
    const erpUrl = new URL(endpoint);
    const secret = erpUrl.pathname.split("/").pop() ?? "";
    const path = `/webhook/invoice-${createHmac("sha256", secret).update("invoice-pdf").digest("hex")}`;
    const response = await fetch(new URL(path, erpUrl), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId }), cache: "no-store" });
    const pdf = Buffer.from(await response.arrayBuffer());
    if (!response.ok || pdf.subarray(0, 5).toString() !== "%PDF-") throw new Error("Invoice file unavailable");
    return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="invoice-${number}.pdf"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return message("החשבונית אינה זמינה כרגע. נסו שוב בעוד רגע.", 502);
  }
}
