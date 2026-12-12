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
  orders: { open: number; paid: number; total: number };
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

  const openOrders = orders.filter((record) => text(record, "Status") === "Pending Payment").length;
  const activeLeads = leads.filter((record) => !["Duplicate", "Closed", "Lost"].includes(text(record, "Status")));
  const openTasks = tasks.filter((record) => text(record, "Status") !== "Done").length;

  const stockItems = products.map((record) => ({ name: text(record, "Name"), category: text(record, "Category"), quantity: num(record, "StockQuantity") }));
  const customerNames = new Map(customers.map((record) => [text(record, "CustomerId"), text(record, "Name")]));

  return {
    sales: { total: salesTotal, invoices: paidInvoices.length, average: paidInvoices.length ? salesTotal / paidInvoices.length : 0, days },
    orders: { open: openOrders, paid: orders.length - openOrders, total: orders.length },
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
