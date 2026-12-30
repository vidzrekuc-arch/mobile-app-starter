// The fields a receipt prints; both the phone app's and the website's sale details have this shape.
export interface GetSaleOutput {
  receiptNo: string;
  createdAt: string;
  status: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  balance: number;
  refundedTotal: number;
  employeeName: string | null;
  customer: { fullName: string; phone: string } | null;
  items: { productName: string; imei: string | null; quantity: number; unitPrice: number; discount: number; lineTotal: number; warrantyDays: number }[];
  payments: { method: string; amount: number; reference: string }[];
  shop: { shopName: string; phone: string; email: string; address: string; receiptFooter: string; returnPolicy: string; taxName: string; taxRate: number };
}
import { dateTime, label, money, warranty } from "./format";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);

/** The receipt as plain text, for WhatsApp. */
export function receiptText(s: GetSaleOutput): string {
  const lines = [
    `*${s.shop.shopName}*`,
    [s.shop.address, s.shop.phone].filter(Boolean).join(" | "),
    "",
    `Receipt ${s.receiptNo}`,
    dateTime(s.createdAt),
    s.customer ? `Customer: ${s.customer.fullName} (${s.customer.phone})` : "",
    `Served by: ${s.employeeName ?? ""}`,
    s.status === "cancelled" ? "*CANCELLED*" : "",
    "",
    ...s.items.flatMap((i) => [
      `${i.quantity} x ${i.productName} @ ${money(i.unitPrice)} = ${money(i.lineTotal)}`,
      i.imei ? `   IMEI/Serial: ${i.imei}` : "",
      i.warrantyDays ? `   ${warranty(i.warrantyDays)}` : "",
    ]),
    "",
    s.discount > 0 ? `Discount: -${money(s.discount)}` : "",
    s.tax > 0 ? `${s.shop.taxName} ${s.shop.taxRate}%: ${money(s.tax)}` : "",
    `*Total: ${money(s.total)}*`,
    ...s.payments.map((p) => `Paid by ${label(p.method)}: ${money(p.amount)}${p.reference ? ` (ref ${p.reference})` : ""}`),
    `Amount paid: ${money(s.amountPaid)}`,
    s.balance > 0 ? `*Balance owed: ${money(s.balance)}*` : "",
    s.refundedTotal > 0 ? `Refunded: ${money(s.refundedTotal)}` : "",
    "",
    s.shop.returnPolicy,
    s.shop.receiptFooter,
  ];
  return lines.filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== "")).join("\n");
}

/** The receipt as a page for printing and for the PDF. */
export function receiptHtml(s: GetSaleOutput): string {
  const row = (a: string, b: string, bold = false) => `<tr${bold ? ' class="b"' : ""}><td>${esc(a)}</td><td class="r">${esc(b)}</td></tr>`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body{font-family:-apple-system,Roboto,Helvetica,Arial,sans-serif;color:#17141f;margin:24px auto;max-width:420px;font-size:13px;line-height:1.45}
  h1{font-size:20px;margin:0;letter-spacing:.5px;text-align:center}
  .c{text-align:center;color:#5e5a6b}.r{text-align:right;white-space:nowrap}.b td{font-weight:700;font-size:15px}
  .m{font-family:Menlo,Consolas,monospace;font-size:11px;color:#5e5a6b}
  table{width:100%;border-collapse:collapse}td{padding:3px 0;vertical-align:top}
  hr{border:0;border-top:1px dashed #9a96a8;margin:10px 0}
  .stamp{border:2px solid #be1e2d;color:#be1e2d;font-weight:800;text-align:center;padding:4px;margin:8px 0;letter-spacing:2px}
  .s{font-size:11px;color:#5e5a6b}
</style></head><body>
<h1>${esc(s.shop.shopName)}</h1>
<div class="c">${esc([s.shop.address, s.shop.phone, s.shop.email].filter(Boolean).join(" · "))}</div>
<hr>
<table>
${row("Receipt", s.receiptNo)}
${row("Date", dateTime(s.createdAt))}
${s.customer ? row("Customer", `${s.customer.fullName} · ${s.customer.phone}`) : ""}
${row("Served by", s.employeeName ?? "")}
</table>
${s.status === "cancelled" ? '<div class="stamp">CANCELLED</div>' : ""}
<hr>
<table>
${s.items
  .map(
    (i) => `<tr><td>${esc(i.productName)}<br><span class="s">${i.quantity} × ${esc(money(i.unitPrice))}${i.discount > 0 ? ` − ${esc(money(i.discount))}` : ""}${i.warrantyDays ? ` · ${esc(warranty(i.warrantyDays))}` : ""}</span>${i.imei ? `<br><span class="m">IMEI/Serial ${esc(i.imei)}</span>` : ""}</td><td class="r">${esc(money(i.lineTotal))}</td></tr>`,
  )
  .join("")}
</table>
<hr>
<table>
${row("Subtotal", money(s.subtotal))}
${s.discount > 0 ? row("Discount", `-${money(s.discount)}`) : ""}
${s.tax > 0 ? row(`${s.shop.taxName} ${s.shop.taxRate}%`, money(s.tax)) : ""}
${row("Total", money(s.total), true)}
${s.payments.map((p) => row(`Paid · ${label(p.method)}${p.reference ? ` (${p.reference})` : ""}`, money(p.amount))).join("")}
${row("Amount paid", money(s.amountPaid))}
${s.balance > 0 ? row("Balance owed", money(s.balance), true) : ""}
${s.refundedTotal > 0 ? row("Refunded", money(s.refundedTotal)) : ""}
</table>
<hr>
<div class="s"><b>Returns:</b> ${esc(s.shop.returnPolicy)}</div>
<div class="c" style="margin-top:10px">${esc(s.shop.receiptFooter)}</div>
</body></html>`;
}

/** A Ghana number as WhatsApp wants it: 0244123456 becomes 233244123456. */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("233")) return digits;
  if (digits.startsWith("0")) return `233${digits.slice(1)}`;
  return digits;
}
