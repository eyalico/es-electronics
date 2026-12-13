import { listRecords, type ErpRecord } from "../../account/data";

// Purchase orders to suppliers, with their lines, as the manager sees them.
export type PurchaseLine = { id: string; product: string; quantity: number; unitCost: number; total: number; stock: number; stockAdded: boolean };
export type PurchaseOrder = {
  id: string; number: string; status: string; createdBy: string; approvedBy: string;
  supplier: { name: string; code: string; contact: string; phone: string; email: string; leadDays: number; terms: string };
  orderDate: string; expectedDate: string; receivedDate: string;
  subtotal: number; vat: number; total: number; late: boolean;
  lines: PurchaseLine[];
};

const text = (record: ErpRecord | undefined, key: string) => String(record?.fields?.[key] ?? "").trim();
const num = (record: ErpRecord | undefined, key: string) => Number(record?.fields?.[key] ?? 0) || 0;
const firstLink = (record: ErpRecord, key: string) => {
  const value = record.fields?.[key];
  return Array.isArray(value) ? String(value[0] ?? "") : "";
};

// Open orders first (drafts, then approved, then sent), newest first within each.
const ORDER = ["Draft", "Approved", "Sent", "Partially Received", "Received", "Cancelled"];

export async function loadPurchaseOrders(): Promise<PurchaseOrder[]> {
  const [orders, lines, suppliers, products] = await Promise.all(["Purchase Orders", "Purchase Order Lines", "Suppliers", "Products"].map((table) => listRecords(table)));
  const supplierById = new Map(suppliers.map((record) => [String(record.id), record]));
  const productById = new Map(products.map((record) => [String(record.id), record]));
  const lineById = new Map(lines.map((record) => [String(record.id), record]));

  return orders.map((order) => {
    const supplier = supplierById.get(firstLink(order, "Supplier"));
    const linkIds = Array.isArray(order.fields?.Lines) ? (order.fields.Lines as unknown[]).map(String) : [];
    const orderLines = linkIds.map((id) => lineById.get(id)).filter((line): line is ErpRecord => Boolean(line)).map((line) => {
      const product = productById.get(firstLink(line, "Product"));
      return {
        id: String(line.id), product: text(product, "Name") || "מוצר", quantity: num(line, "Quantity"), unitCost: num(line, "UnitCost"),
        total: num(line, "LineTotal") || num(line, "Quantity") * num(line, "UnitCost"), stock: num(product, "StockQuantity"), stockAdded: line.fields?.StockAdded === true,
      };
    });
    return {
      id: String(order.id), number: text(order, "PONumber"), status: text(order, "Status") || "Draft", createdBy: text(order, "CreatedBy"), approvedBy: text(order, "ApprovedBy"),
      supplier: {
        name: text(supplier, "Name"), code: text(supplier, "Supplier ID"), contact: text(supplier, "Contact Person"), phone: text(supplier, "Phone"),
        email: text(supplier, "Email"), leadDays: num(supplier, "Lead Time (days)"), terms: text(supplier, "Payment Terms"),
      },
      orderDate: text(order, "OrderDate"), expectedDate: text(order, "ExpectedDate"), receivedDate: text(order, "ReceivedDate"),
      subtotal: num(order, "Subtotal"), vat: num(order, "VAT"), total: num(order, "Total"), late: text(order, "IsLate") !== "",
      lines: orderLines,
    };
  }).sort((a, b) => (ORDER.indexOf(a.status) - ORDER.indexOf(b.status)) || b.orderDate.localeCompare(a.orderDate));
}
