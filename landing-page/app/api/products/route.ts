import { NextResponse } from "next/server";

type ProductFields = {
  Name?: unknown;
  Category?: unknown;
  Price?: unknown;
  Description?: unknown;
  InStock?: unknown;
  StockQuantity?: unknown;
  ImageUrl?: unknown;
  ImageCredit?: unknown;
  ImageCreditUrl?: unknown;
};

export async function GET() {
  const apiUrl = process.env.ERP_API_URL;
  if (!apiUrl) {
    return NextResponse.json({ success: false, error: "שירות המוצרים אינו מוגדר", data: [] }, { status: 500 });
  }

  try {
    const upstream = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "list", table: "Products" }),
      cache: "no-store",
    });
    const result = await upstream.json();
    if (!upstream.ok || !result.success || !Array.isArray(result.data)) {
      return NextResponse.json({ success: false, error: result.error || "לא ניתן לטעון את קטלוג המוצרים", data: [] }, { status: 502 });
    }

    const data = result.data
      .map((record: { id?: string; fields?: ProductFields }) => {
        const fields = record.fields ?? {};
        const stockQuantity = typeof fields.StockQuantity === "number" ? fields.StockQuantity : undefined;
        return {
          id: record.id ?? String(fields.Name ?? "product"),
          name: String(fields.Name ?? "מוצר ללא שם"),
          category: String(fields.Category ?? "מוצרים לבית"),
          price: Number(fields.Price ?? 0),
          description: String(fields.Description ?? "פתרון איכותי לבית ולעסק."),
          inStock: stockQuantity !== undefined ? stockQuantity > 0 : fields.InStock !== false,
          stockQuantity,
          imageUrl: typeof fields.ImageUrl === "string" ? fields.ImageUrl : undefined,
          imageCredit: typeof fields.ImageCredit === "string" ? fields.ImageCredit : undefined,
          imageCreditUrl: typeof fields.ImageCreditUrl === "string" ? fields.ImageCreditUrl : undefined,
        };
      })
      .filter((product: { name: string; price: number }) => product.name && Number.isFinite(product.price));

    return NextResponse.json({ success: true, data });
  } catch {
    return NextResponse.json({ success: false, error: "שירות המוצרים אינו זמין כרגע", data: [] }, { status: 502 });
  }
}
