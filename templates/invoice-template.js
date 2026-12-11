// תבנית החשבונית של ES Electronics, כפי שהיא רצה באוטומציה WF8 (צומת Build Invoice HTML).
// מקבלת חשבונית, לקוח והזמנה ומחזירה מסמך HTML בגודל A4, מימין לשמאל. Gotenberg ממיר אותו ל-PDF.

// buildInvoiceHtml({ invoice, customer, order }) -> full HTML document (A4, RTL)
function buildInvoiceHtml({ invoice, customer, order }) {
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const shortId = (v) => String(v ?? '').replace(/([0-9a-f]{8})-[0-9a-f-]{27}$/i, '$1').toUpperCase();
  const money = (v) => '<bdi dir="ltr">₪' + Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</bdi>';
  const d = new Date(invoice.Created || Date.now());
  const date = d.toLocaleDateString('he-IL', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric' });
  let notes = {};
  try { notes = JSON.parse(order.Notes || '{}') || {}; } catch (e) { notes = {}; }
  const total = Number(invoice.Total || 0);
  const net = Number(invoice.Amount || 0);
  const vat = Number(invoice.VatAmount ?? Math.round((total - net) * 100) / 100);
  let items = (Array.isArray(notes.items) ? notes.items : []).map((i) => ({ name: i.ProductName, qty: Number(i.Quantity) || 1, price: Number(i.UnitPrice) || 0 }));
  // Only list items when they add up to the invoice total; otherwise show one summary line.
  if (!items.length || Math.abs(items.reduce((s, i) => s + i.qty * i.price, 0) - total) > 0.01) items = [{ name: 'רכישה באתר ES Electronics', qty: 1, price: total }];
  const paid = invoice.PaymentStatus === 'Paid';
  const method = notes.paymentMethod === 'Simulated Card'
    ? 'כרטיס אשראי (הדגמה)' + (/^\d{4}$/.test(notes.cardLast4 || '') ? ' <bdi dir="ltr">•••• ' + notes.cardLast4 + '</bdi>' : '')
    : notes.paymentMethod ? 'העברה בנקאית' : '—';
  const dl = notes.delivery || {};
  const address = [dl.address, dl.city, dl.postalCode].filter(Boolean).join(', ') || customer.Address || '';
  const ltr = (v) => '<bdi dir="ltr">' + esc(v) + '</bdi>';
  const line = (v) => (v ? '<div>' + v + '</div>' : '');
  const rows = items.map((i, n) => '<tr><td class="n">' + (n + 1) + '</td><td class="name"><bdi>' + esc(i.name) + '</bdi></td><td class="c">' + i.qty + '</td><td class="m">' + money(i.price) + '</td><td class="m b">' + money(i.qty * i.price) + '</td></tr>').join('');
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>${esc(invoice.InvoiceNumber)}</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700;800&display=swap');
@page{size:A4;margin:0}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0}
body{width:210mm;min-height:296mm;display:flex;flex-direction:column;font-family:Heebo,Arial,sans-serif;color:#10253f;background:#fff;font-size:10.5pt;line-height:1.5}
.top{position:relative;overflow:hidden;background:linear-gradient(120deg,#10253f 0%,#0b55a2 75%,#1678d4 100%);color:#fff;padding:13mm 16mm 20mm;display:flex;justify-content:space-between;align-items:flex-start}
.top:before,.top:after{content:"";position:absolute;border:9mm solid rgba(255,255,255,.06);border-radius:50%}
.top:before{width:80mm;height:80mm;left:-26mm;top:-34mm}.top:after{width:46mm;height:46mm;left:44mm;bottom:-32mm}
.brand{display:flex;gap:4.5mm;align-items:center;position:relative}
.logo{width:16mm;height:16mm;border-radius:4.5mm;background:#fff;color:#0b55a2;font-weight:800;font-size:17pt;letter-spacing:-1px;display:grid;place-items:center}
.brand b{display:block;text-align:right;font-size:17pt;font-weight:800;line-height:1.2}.brand span{font-size:9.5pt;opacity:.85}
.doc{text-align:left;position:relative}.doc h1{margin:0;font-size:25pt;font-weight:800;line-height:1.1}.doc div{font-size:10.5pt;opacity:.9;margin-top:1.5mm}
.meta{position:relative;margin:-11mm 16mm 0;background:#fff;border:1px solid #dbe7f2;border-radius:4mm;box-shadow:0 2mm 7mm rgba(16,37,63,.10);display:grid;grid-template-columns:repeat(4,auto);justify-content:space-between;align-items:center;gap:5mm;padding:5mm 7mm}
.meta small,.lbl{display:block;color:#63758a;font-size:8.5pt}.meta b{font-weight:700;font-size:10.5pt;white-space:nowrap}
.pill{display:inline-block;border-radius:99px;padding:1.6mm 5mm;font-weight:700;font-size:10.5pt}
.ok{background:#e2f6ec;color:#147a4b}.wait{background:#fff1dc;color:#9a5a00}
main{padding:9mm 16mm 0;flex:1}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-bottom:8mm}
.card{background:#f5f9fd;border-radius:4mm;padding:5mm 6mm}
.card .lbl{font-weight:700;color:#1678d4;margin-bottom:1mm}.card b{font-size:12.5pt;display:block;margin-bottom:.5mm}.card div{color:#42566d;font-size:9.5pt}
table{width:100%;border-collapse:separate;border-spacing:0}
thead{display:table-header-group}tr{break-inside:avoid}
th{background:#10253f;color:#fff;font-weight:500;font-size:9.5pt;padding:3.2mm 4mm;text-align:right}
th:first-child{border-radius:0 3mm 3mm 0}th:last-child{border-radius:3mm 0 0 3mm}
td{padding:3.8mm 4mm;border-bottom:1px solid #e3ecf5}
.n{width:10mm;color:#63758a}.name{font-weight:500}.c{text-align:center;width:18mm}.m{text-align:left;white-space:nowrap;width:33mm}.b{font-weight:700}
.sum{display:flex;justify-content:space-between;align-items:flex-end;gap:10mm;margin-top:7mm;break-inside:avoid}
.thanks{max-width:78mm}.thanks b{font-size:14pt;display:block;color:#0b55a2}.thanks span{color:#63758a;font-size:9.5pt}
.tot{width:82mm}.tot div{display:flex;justify-content:space-between;padding:1.6mm 5mm;color:#42566d}
.tot .g{margin-top:2mm;background:linear-gradient(120deg,#0b55a2,#1678d4);color:#fff;border-radius:3.5mm;padding:4mm 5mm;align-items:center;font-weight:700;font-size:12pt}.tot .g bdi{font-size:18pt;font-weight:800}
footer{margin:10mm 16mm 0;padding:4mm 0 8mm;border-top:1px solid #dbe7f2;display:flex;justify-content:space-between;gap:8mm;color:#63758a;font-size:8.5pt;break-inside:avoid}
footer b{color:#10253f}
</style></head><body>
<div class="top"><div class="brand"><div class="logo" dir="ltr">ES</div><div><b dir="ltr">ES Electronics</b><span>פתרונות אלקטרוניקה לבית ולעסק</span></div></div>
<div class="doc"><h1>חשבונית מס</h1><div>${ltr(shortId(invoice.InvoiceNumber))}</div></div></div>
<div class="meta"><div><small>תאריך</small><b>${esc(date)}</b></div><div><small>מספר הזמנה</small><b>${order.OrderId ? ltr(shortId(order.OrderId)) : '—'}</b></div><div><small>אמצעי תשלום</small><b>${method}</b></div><div><span class="pill ${paid ? 'ok' : 'wait'}">${paid ? '✓ שולם' : 'ממתין לתשלום'}</span></div></div>
<main><div class="parties"><div class="card"><span class="lbl">לכבוד</span><b><bdi>${esc(customer.Name || invoice.CustomerId)}</bdi></b>${line(esc(address))}${line(customer.Phone && ltr(customer.Phone))}${line(customer.Email && ltr(customer.Email))}</div>
<div class="card"><span class="lbl">מאת</span><b>אי אס אלקטרוניקה בע״מ</b><div>רחוב הברזל 30, תל אביב</div><div>${ltr('es-electronics-erp.vercel.app')}</div></div></div>
<table><thead><tr><th>#</th><th>מוצר</th><th class="c">כמות</th><th class="m">מחיר ליחידה</th><th class="m">סה״כ</th></tr></thead><tbody>${rows}</tbody></table>
<div class="sum"><div class="thanks"><b>תודה שקניתם אצלנו!</b><span>המחירים בטבלה כוללים מע״מ. אפשר לצפות בהזמנה ובחשבונית באזור האישי באתר.</span></div>
<div class="tot"><div><span>סכום לפני מע״מ</span><span>${money(net)}</span></div><div><span>מע״מ 18%</span><span>${money(vat)}</span></div><div class="g"><span>${paid ? 'סה״כ שולם' : 'סה״כ לתשלום'}</span>${money(total)}</div></div></div></main>
<footer><span><b>שירות לקוחות בטלגרם:</b> ${ltr('@EyalERPCustomerServiceBot')}</span><span>מסמך לדוגמה מפרויקט גמר לימודי. אין חיוב אמיתי.</span></footer>
</body></html>`;
}

if (typeof module !== "undefined") module.exports = { buildInvoiceHtml };
