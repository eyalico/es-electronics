import { listRecords, type ErpRecord } from "../account/data";

// Managers are listed by email in ADMIN_EMAILS, so the list stays out of the code.
// Commas, semicolons, spaces or new lines all separate emails, and stray quotes are ignored.
export function adminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS ?? process.env.admin_emails ?? "";
  return raw.split(/[\s,;]+/).map((value) => value.replace(/^["']+|["']+$/g, "").trim().toLowerCase()).filter(Boolean);
}

export function isAdminEmail(email: string): boolean {
  return adminEmails().includes(email.trim().toLowerCase());
}

const text = (record: ErpRecord, key: string) => String(record.fields?.[key] ?? "").trim();
const num = (record: ErpRecord, key: string) => Number(record.fields?.[key] ?? 0) || 0;

export type DayTotal = { date: string; total: number };
export type StockItem = { name: string; category: string; quantity: number };
export type RecentOrder = { id: string; date: string; customer: string; total: number; status: string };
export type LeadItem = { name: string; product: string; status: string; created: string };

export type Dashboard = {
  sales: { total: number; invoices: number; average: number; days: DayTotal[] };
  orders: { open: number; paid: number; total: number; week: number; prevWeek: number };
  leads: { active: number; fresh: number; total: number; latest: LeadItem[] };
  tasks: { open: number; done: number; total: number };
  stock: { products: number; inStock: number; low: StockItem[]; out: StockItem[] };
  recentOrders: RecentOrder[];
  updatedAt: string;
};

const LOW_STOCK_MAX = 4;
const CHART_DAYS = 14;

function localDay(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
}

export async function loadDashboard(): Promise<Dashboard> {
  const [orders, invoices, leads, tasks, products, customers] = await Promise.all(
    ["Orders", "Invoices", "Leads", "Tasks", "Products", "Customers"].map((table) => listRecords(table)),
  );

  const paidInvoices = invoices.filter((record) => text(record, "PaymentStatus") === "Paid");
  const salesTotal = paidInvoices.reduce((sum, record) => sum + num(record, "Total"), 0);

  const today = localDay(new Date().toISOString());
  const byDay = new Map<string, number>();
  for (const record of paidInvoices) {
    const day = localDay(text(record, "Created"));
    if (day) byDay.set(day, (byDay.get(day) ?? 0) + num(record, "Total"));
  }
  const days: DayTotal[] = [];
  for (let offset = CHART_DAYS - 1; offset >= 0; offset -= 1) {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - offset);
    const key = date.toISOString().slice(0, 10);
    days.push({ date: key, total: Math.round(byDay.get(key) ?? 0) });
  }

  const weekStart = days[CHART_DAYS - 7]?.date ?? today;
  const prevStart = days[0]?.date ?? today;
  const orderDay = (record: ErpRecord) => localDay(text(record, "OrderDate"));
  const ordersWeek = orders.filter((record) => orderDay(record) >= weekStart).length;
  const ordersPrevWeek = orders.filter((record) => orderDay(record) >= prevStart && orderDay(record) < weekStart).length;
  const openOrders = orders.filter((record) => text(record, "Status") === "Pending Payment").length;
  // Leads who already ordered (same email, on or after the day they came in) are no longer active.
  const customerEmail = new Map(customers.map((record) => [text(record, "CustomerId"), text(record, "Email").toLowerCase()]));
  const bought = (lead: ErpRecord) => orders.some((order) => customerEmail.get(text(order, "CustomerId")) === text(lead, "Email").toLowerCase()
    && text(lead, "Email") !== "" && text(order, "OrderDate") >= localDay(text(lead, "Created")));
  const activeLeads = leads.filter((record) => !["Duplicate", "Missing Data", "Closed", "Lost", "Won"].includes(text(record, "Status")) && !bought(record));
  const openTasks = tasks.filter((record) => text(record, "Status") !== "Done").length;

  const stockItems = products.map((record) => ({ name: text(record, "Name"), category: text(record, "Category"), quantity: num(record, "StockQuantity") }));
  const customerNames = new Map(customers.map((record) => [text(record, "CustomerId"), text(record, "Name")]));

  return {
    sales: { total: salesTotal, invoices: paidInvoices.length, average: paidInvoices.length ? salesTotal / paidInvoices.length : 0, days },
    orders: { open: openOrders, paid: orders.length - openOrders, total: orders.length, week: ordersWeek, prevWeek: ordersPrevWeek },
    leads: {
      active: activeLeads.length,
      fresh: leads.filter((record) => text(record, "Status") === "New").length,
      total: leads.length,
      latest: [...activeLeads].sort((a, b) => text(b, "Created").localeCompare(text(a, "Created"))).slice(0, 4)
        .map((record) => ({ name: text(record, "Name"), product: text(record, "InterestedProduct"), status: text(record, "Status"), created: localDay(text(record, "Created")) })),
    },
    tasks: { open: openTasks, done: tasks.length - openTasks, total: tasks.length },
    stock: {
      products: products.length,
      inStock: stockItems.filter((item) => item.quantity > 0).length,
      low: stockItems.filter((item) => item.quantity > 0 && item.quantity <= LOW_STOCK_MAX).sort((a, b) => a.quantity - b.quantity),
      out: stockItems.filter((item) => item.quantity <= 0),
    },
    recentOrders: [...orders].sort((a, b) => text(b, "OrderDate").localeCompare(text(a, "OrderDate"))).slice(0, 6)
      .map((record) => ({ id: text(record, "OrderId"), date: text(record, "OrderDate"), customer: customerNames.get(text(record, "CustomerId")) || "לקוח", total: num(record, "Total"), status: text(record, "Status") })),
    updatedAt: new Date().toISOString(),
  };
}

export type OrderLine = { name: string; quantity: number; unitPrice: number };
export type OrderRow = {
  id: string; date: string; status: string; total: number;
  customer: { name: string; email: string; phone: string };
  items: OrderLine[];
  delivery: string;
  payment: string;
  invoice: { number: string; status: string; hasPdf: boolean } | null;
  // "lead": the buyer left details in the site form before this order. "direct": bought without that.
  source: "lead" | "direct";
  leadName: string;
};

export async function loadOrders(): Promise<OrderRow[]> {
  const [orders, customers, invoices, leads] = await Promise.all(["Orders", "Customers", "Invoices", "Leads"].map((table) => listRecords(table)));
  const customerById = new Map(customers.map((record) => [text(record, "CustomerId"), record]));
  // The earliest lead for each email: orders on or after that day came through the lead.
  const leadByEmail = new Map<string, { name: string; day: string }>();
  for (const lead of leads) {
    const email = text(lead, "Email").trim().toLowerCase();
    if (!email || text(lead, "Status") === "Missing Data") continue;
    const day = localDay(text(lead, "Created"));
    const known = leadByEmail.get(email);
    if (!known || day < known.day) leadByEmail.set(email, { name: text(lead, "Name"), day });
  }
  const invoiceByNumber = new Map(invoices.map((record) => [text(record, "InvoiceNumber"), record]));

  const sourceOf = (email: string, date: string): { source: "lead" | "direct"; leadName: string } => {
    const lead = leadByEmail.get(email.trim().toLowerCase());
    return lead && date >= lead.day ? { source: "lead", leadName: lead.name } : { source: "direct", leadName: "" };
  };

  return orders.map((order) => {
    const id = text(order, "OrderId");
    const customer = customerById.get(text(order, "CustomerId"));
    let notes: { items?: Array<{ ProductName?: string; Quantity?: number; UnitPrice?: number }>; delivery?: { address?: string; city?: string }; paymentMethod?: string; cardLast4?: string } = {};
    try { notes = JSON.parse(text(order, "Notes")); } catch { /* Older orders keep plain text notes. */ }
    const items = Array.isArray(notes.items) && notes.items.length
      ? notes.items.map((item) => ({ name: String(item.ProductName ?? "מוצר"), quantity: Number(item.Quantity ?? 1), unitPrice: Number(item.UnitPrice ?? 0) }))
      : text(order, "ProductName") ? [{ name: text(order, "ProductName"), quantity: num(order, "Quantity") || 1, unitPrice: 0 }] : [];
    // Older orders: INV-WEB-<full id>. Newer orders: INV-<8 characters>.
    const invoice = invoiceByNumber.get(`INV-${id}`) ?? invoiceByNumber.get(`INV-${id.replace(/^WEB-/, "")}`);
    return {
      id,
      date: text(order, "OrderDate"),
      status: text(order, "Status"),
      total: num(order, "Total"),
      customer: { name: customer ? text(customer, "Name") : "", email: customer ? text(customer, "Email") : "", phone: customer ? text(customer, "Phone") : "" },
      ...sourceOf(customer ? text(customer, "Email") : "", text(order, "OrderDate")),
      items,
      delivery: [notes.delivery?.address, notes.delivery?.city].filter(Boolean).join(", "),
      payment: notes.paymentMethod ? `${notes.paymentMethod === "Simulated Card" ? "כרטיס אשראי (הדמיה)" : notes.paymentMethod}${notes.cardLast4 ? ` ···· ${notes.cardLast4}` : ""}` : "",
      invoice: invoice ? { number: text(invoice, "InvoiceNumber"), status: text(invoice, "Status"), hasPdf: text(invoice, "Status") === "Generated" && /^https:\/\/drive\.google\.com\//i.test(text(invoice, "PdfUrl")) } : null,
    };
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export type ProductRow = { id: string; name: string; category: string; price: number; quantity: number; image: string; description: string };

export async function loadProducts(): Promise<ProductRow[]> {
  const products = await listRecords("Products");
  return products.map((record) => ({
    id: String(record.id ?? ""),
    name: text(record, "Name"),
    category: text(record, "Category"),
    price: num(record, "Price"),
    quantity: num(record, "StockQuantity"),
    image: /^https:\/\//.test(text(record, "ImageUrl")) ? text(record, "ImageUrl") : "",
    description: text(record, "Description"),
  })).filter((product) => product.id).sort((a, b) => a.name.localeCompare(b.name));
}

export const LOW_STOCK_LIMIT = LOW_STOCK_MAX;

export type InvoiceRow = { number: string; created: string; customer: string; email: string; amount: number; vat: number; total: number; status: string; payment: string; hasPdf: boolean; orderId: string };

export async function loadInvoices(): Promise<InvoiceRow[]> {
  const [invoices, customers, orders] = await Promise.all(["Invoices", "Customers", "Orders"].map((table) => listRecords(table)));
  const customerById = new Map(customers.map((record) => [text(record, "CustomerId"), record]));
  const orderIds = new Set(orders.map((record) => text(record, "OrderId")));
  return invoices.map((record) => {
    const number = text(record, "InvoiceNumber");
    const customer = customerById.get(text(record, "CustomerId"));
    // INV-WEB-<id> or INV-<id> both point back to order WEB-<id>.
    const bare = number.replace(/^INV-/, "");
    const orderId = orderIds.has(bare) ? bare : orderIds.has(`WEB-${bare}`) ? `WEB-${bare}` : "";
    return {
      number,
      created: text(record, "Created"),
      customer: text(record, "PayerName") || (customer ? text(customer, "Name") : ""),
      email: customer ? text(customer, "Email") : "",
      amount: num(record, "Amount"),
      vat: num(record, "VatAmount"),
      total: num(record, "Total"),
      status: text(record, "Status"),
      payment: text(record, "PaymentStatus"),
      hasPdf: text(record, "Status") === "Generated" && /^https:\/\/drive\.google\.com\//i.test(text(record, "PdfUrl")),
      orderId,
    };
  }).filter((row) => row.number).sort((a, b) => b.created.localeCompare(a.created));
}

export type LeadPurchase = { orderId: string; date: string; total: number };
export type LeadRow = { id: string; name: string; email: string; company: string; type: string; product: string; status: string; created: string; purchase: LeadPurchase | null };
export type TaskRow = { id: string; title: string; status: string };

export async function loadLeadsAndTasks(): Promise<{ leads: LeadRow[]; tasks: TaskRow[] }> {
  const [leads, tasks, customers, orders] = await Promise.all(["Leads", "Tasks", "Customers", "Orders"].map((table) => listRecords(table)));
  // A lead bought something when an order came from a customer with the same email, on or after the day the lead came in.
  const emailOf = new Map(customers.map((record) => [text(record, "CustomerId"), text(record, "Email").toLowerCase()]));
  const ordersByEmail = new Map<string, LeadPurchase[]>();
  for (const order of orders) {
    const email = emailOf.get(text(order, "CustomerId"));
    if (!email) continue;
    ordersByEmail.set(email, [...(ordersByEmail.get(email) ?? []), { orderId: text(order, "OrderId"), date: text(order, "OrderDate"), total: num(order, "Total") }]);
  }
  const purchaseFor = (email: string, created: string): LeadPurchase | null => {
    const since = localDay(created);
    return (ordersByEmail.get(email.toLowerCase()) ?? []).filter((order) => order.date >= since).sort((a, b) => a.date.localeCompare(b.date))[0] ?? null;
  };
  return {
    leads: leads.map((record) => ({
      id: String(record.id ?? ""), name: text(record, "Name"), email: text(record, "Email"), company: text(record, "Company"),
      type: text(record, "CustomerType"), product: text(record, "InterestedProduct"), status: text(record, "Status"), created: text(record, "Created"),
      purchase: text(record, "Email") ? purchaseFor(text(record, "Email"), text(record, "Created")) : null,
    })).sort((a, b) => b.created.localeCompare(a.created)),
    tasks: tasks.map((record) => ({ id: String(record.id ?? ""), title: text(record, "Title"), status: text(record, "Status") }))
      .filter((task) => task.id).sort((a, b) => Number(a.status === "Done") - Number(b.status === "Done") || a.title.localeCompare(b.title, "he")),
  };
}
