import { NextResponse } from "next/server";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const apiUrl = () => process.env.ERP_API_URL;
type ErpRecord = { id?: string; fields?: Record<string, unknown> };
type OrderItem = { productId: string; productName: string; quantity: number; unitPrice: number };

async function callErp(action: string, table: string, payload?: Record<string, unknown>): Promise<unknown> {
  const endpoint = apiUrl();
  if (!endpoint) throw new Error("שירות ההזמנות אינו מוגדר");
  const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, table, ...(payload ? { payload } : {}) }), cache: "no-store" });
  const text = await response.text();
  if (!text.trim()) throw new Error(`שירות ה-ERP לא החזיר תשובה בשלב ${table} (${response.status}). ייתכן שהפעולה בוצעה; אפשר לנסות שוב בלי לרענן את הדף.`);
  let result: { success?: boolean; data?: unknown; error?: string };
  try {
    result = JSON.parse(text);
  } catch {
    throw new Error(`שירות ה-ERP החזיר תשובה לא תקינה בשלב ${table} (${response.status}).`);
  }
  if (!response.ok || !result.success) throw new Error(result.error || `שירות ה-ERP דחה את הפעולה בשלב ${table} (${response.status}).`);
  return result.data;
}

async function listRecords(table: string): Promise<ErpRecord[]> {
  const records = await callErp("list", table);
  if (!Array.isArray(records)) throw new Error(`שירות ה-ERP לא החזיר רשומות עבור ${table}.`);
  return records as ErpRecord[];
}

async function deductStock(orderRecordId: string, orderId: string, items: OrderItem[]): Promise<void> {
  const erpEndpoint = apiUrl();
  if (!erpEndpoint) throw new Error("שירות ההזמנות אינו מוגדר");
  const endpoint = process.env.ERP_STOCK_WEBHOOK_URL || new URL("/webhook/order-stock", erpEndpoint).toString();
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderRecordId, status: "Paid", items }),
      cache: "no-store",
    });
    const text = await response.text();
    const result = text ? JSON.parse(text) as { success?: boolean; error?: string } : null;
    if (!response.ok || !result?.success) throw new Error(result?.error || `ניכוי המלאי נכשל (${response.status}).`);
  } catch (error) {
    // A write can succeed even if its webhook response is lost.
    const orders = await listRecords("Orders");
    if (orders.some((record) => record.fields?.OrderId === orderId && record.fields?.Status === "Stock Deducted")) return;
    throw error;
  }
}

// Leads that may still buy, closed ones included. Duplicates and leads missing data are left as they are.
const OPEN_LEAD = ["New", "Ready", "Contacted", "Followed Up", "Replied", "Closed"];

// A lead who orders becomes "Won", so the sales emails (WF3/WF4a) and the AI replies (WF4b) stop for them.
// Best effort: the order never fails because of this.
async function markLeadWon(email: string): Promise<void> {
  try {
    const endpoint = apiUrl();
    if (!endpoint) return;
    const leads = await listRecords("Leads");
    const open = leads.filter((record) => String(record.fields?.Email ?? "").trim().toLowerCase() === email && OPEN_LEAD.includes(String(record.fields?.Status ?? "")));
    await Promise.all(open.map((record) => fetch(endpoint, {
      method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
      body: JSON.stringify({ action: "update", table: "Leads", recordId: record.id, payload: { Status: "Won" } }),
    })));
  } catch {
    // The leads screen still shows the purchase by matching emails.
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as { checkoutId?: unknown; customer?: Record<string, unknown>; payment?: Record<string, unknown>; items?: Array<Record<string, unknown>>; total?: unknown };
    const customer = body.customer ?? {};
    const payment = body.payment ?? {};
    const items = Array.isArray(body.items) ? body.items : [];
    const name = String(customer.name ?? "").trim();
    const email = String(customer.email ?? "").trim().toLowerCase();
    const phone = String(customer.phone ?? "").trim();
    const address = String(customer.address ?? "").trim();
    const city = String(customer.city ?? "").trim();
    const total = Number(body.total);
    const checkoutId = String(body.checkoutId ?? "").trim();
    if (name.length < 2 || name.length > 120) return NextResponse.json({ success: false, error: "יש להזין שם מלא" }, { status: 400 });
    if (!emailPattern.test(email)) return NextResponse.json({ success: false, error: "יש להזין אימייל תקין" }, { status: 400 });
    if (phone.length < 7 || address.length < 3 || city.length < 2) return NextResponse.json({ success: false, error: "יש להשלים פרטי משלוח וטלפון" }, { status: 400 });
    if (!items.length || !Number.isFinite(total) || total <= 0) return NextResponse.json({ success: false, error: "העגלה ריקה" }, { status: 400 });
    if (!/^[a-f0-9-]{36}$/i.test(checkoutId)) return NextResponse.json({ success: false, error: "מזהה ההזמנה אינו תקין. רעננו את הדף ונסו שוב." }, { status: 400 });
    const paymentMethod = String(payment.method ?? "");
    const last4 = String(payment.last4 ?? "");
    if (paymentMethod === "Simulated Card" && !/^\d{4}$/.test(last4)) return NextResponse.json({ success: false, error: "יש להזין כרטיס הדגמה תקין בן 4 ספרות אחרונות" }, { status: 400 });
    const isSimulatedPaid = paymentMethod === "Simulated Card";
    const orderItems: OrderItem[] = items.map((item) => ({
      productId: String(item.ProductId ?? "").trim(),
      productName: String(item.ProductName ?? "").trim(),
      quantity: Number(item.Quantity),
      unitPrice: Number(item.UnitPrice),
    }));
    if (orderItems.length > 10 || orderItems.some((item) => !item.productId || !item.productName || !Number.isInteger(item.quantity) || item.quantity < 1 || !Number.isFinite(item.unitPrice) || item.unitPrice <= 0) || new Set(orderItems.map((item) => item.productId)).size !== orderItems.length) {
      return NextResponse.json({ success: false, error: "ההזמנה חייבת להכיל עד 10 מוצרים שונים עם כמות ומחיר תקינים." }, { status: 400 });
    }

    // Short, readable numbers; the same checkoutId (a retry) always gives the same ones.
    const shortId = checkoutId.slice(0, 8).toUpperCase();
    const orderId = `WEB-${shortId}`;
    const invoiceNumber = `INV-${shortId}`;
    const orders = await listRecords("Orders");
    let orderRecord = orders.find((record) => record.fields?.OrderId === orderId);
    if (orderRecord) {
      let savedItems: OrderItem[] = [];
      try {
        const notes = JSON.parse(String(orderRecord.fields?.Notes ?? ""));
        savedItems = (notes.items ?? []).map((item: Record<string, unknown>) => ({ productId: String(item.ProductId ?? ""), productName: String(item.ProductName ?? ""), quantity: Number(item.Quantity), unitPrice: Number(item.UnitPrice) }));
      } catch {
        throw new Error("לא ניתן לאמת את פריטי ההזמנה הקיימת.");
      }
      const itemsKey = (value: OrderItem[]) => JSON.stringify([...value].sort((a, b) => a.productId.localeCompare(b.productId)));
      if (Number(orderRecord.fields?.Total) !== total || itemsKey(savedItems) !== itemsKey(orderItems)) {
        return NextResponse.json({ success: false, error: "פרטי ההזמנה השתנו מאז הניסיון הקודם. יש לפתוח רכישה חדשה." }, { status: 409 });
      }
    } else {
      const products = await listRecords("Products");
      let calculatedTotal = 0;
      for (const item of orderItems) {
        const product = products.find((record) => record.id === item.productId);
        const fields = product?.fields ?? {};
        const stock = Number(fields.StockQuantity);
        if (!product || fields.Name !== item.productName || !Number.isFinite(stock) || stock < item.quantity) {
          return NextResponse.json({ success: false, error: `המוצר ${item.productName} אינו זמין בכמות שביקשתם.` }, { status: 409 });
        }
        if (Math.round(Number(fields.Price) * 100) !== Math.round(item.unitPrice * 100)) {
          return NextResponse.json({ success: false, error: `המחיר של ${item.productName} השתנה. רעננו את הדף לפני ההזמנה.` }, { status: 409 });
        }
        calculatedTotal += Math.round(item.unitPrice * 100) * item.quantity;
      }
      if (calculatedTotal !== Math.round(total * 100)) return NextResponse.json({ success: false, error: "סכום ההזמנה אינו תואם את המוצרים בעגלה." }, { status: 400 });
    }

    let customerId = String(orderRecord?.fields?.CustomerId ?? "");
    if (!customerId) {
      const customers = await listRecords("Customers");
      let customerRecord = customers.find((record) => String(record.fields?.Email ?? "").toLowerCase() === email);
      if (!customerRecord?.fields?.CustomerId) {
        customerRecord = await callErp("create", "Customers", { CustomerId: `CUST-${shortId}`, Name: name, Email: email, Phone: phone, Address: `${address}, ${city}`, Status: "Active" }) as ErpRecord;
      }
      customerId = String(customerRecord.fields?.CustomerId ?? "");
    }
    if (!customerId) throw new Error("לא התקבל מזהה לקוח משירות ה-ERP.");

    if (!orderRecord) {
      orderRecord = await callErp("create", "Orders", {
        OrderId: orderId,
        CustomerId: customerId,
        OrderDate: new Date().toISOString().slice(0, 10),
        Status: isSimulatedPaid ? "Paid" : "Pending Payment",
        Total: total,
        Notes: JSON.stringify({ items, delivery: { address, city, postalCode: customer.postalCode ?? "" }, paymentMethod, cardLast4: isSimulatedPaid ? last4 : null }),
        ...(orderItems.length === 1 ? { ProductName: orderItems[0].productName, Quantity: orderItems[0].quantity } : {}),
      }) as ErpRecord;
    }

    await markLeadWon(email);

    let stockDeducted = orderRecord.fields?.Status === "Stock Deducted";
    if (isSimulatedPaid && !stockDeducted) {
      if (!orderRecord.id) throw new Error("לא התקבל מזהה רשומת הזמנה לניכוי מלאי.");
      await deductStock(orderRecord.id, orderId, orderItems);
      stockDeducted = true;
    }

    const invoices = await listRecords("Invoices");
    let invoiceRecord = invoices.find((record) => record.fields?.InvoiceNumber === invoiceNumber);
    if (!invoiceRecord) {
      const amount = Math.round((total / 1.18) * 100) / 100;
      invoiceRecord = await callErp("create", "Invoices", {
        InvoiceNumber: invoiceNumber,
        CustomerId: customerId,
        PayerName: name,
        Amount: amount,
        VatAmount: Math.round((total - amount) * 100) / 100,
        Total: total,
        Status: isSimulatedPaid ? "Paid" : "New",
        PaymentStatus: isSimulatedPaid ? "Paid" : "Pending",
      }) as ErpRecord;
    }
    const invoiceId = String(invoiceRecord.id ?? "");
    let documentQueued = false;
    if (invoiceId && isSimulatedPaid) {
      const invoiceStatus = String(invoiceRecord.fields?.Status ?? "");
      if (invoiceStatus === "Ready" || invoiceStatus === "Generated") {
        documentQueued = true;
      } else {
        try {
          await callErp("generateDocument", "Invoices", { recordId: invoiceId });
          documentQueued = true;
        } catch {
          // The update may have succeeded despite an empty webhook response.
          try {
            const currentInvoices = await listRecords("Invoices");
            const currentStatus = String(currentInvoices.find((record) => record.id === invoiceId)?.fields?.Status ?? "");
            documentQueued = currentStatus === "Ready" || currentStatus === "Generated";
          } catch {
            documentQueued = false;
          }
        }
      }
    }

    return NextResponse.json({ success: true, data: { orderId: String(orderRecord.fields?.OrderId ?? orderId), invoiceNumber, customerId, invoiceId: invoiceId || null, payment: isSimulatedPaid ? "paid_simulation" : "pending", stockDeducted, documentQueued, emailQueued: false } });
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "לא הצלחנו ליצור את ההזמנה" }, { status: 502 });
  }
}
