import { NextResponse } from "next/server";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const name = String(body.Name ?? "").trim();
    const email = String(body.Email ?? "").trim().toLowerCase();
    const company = String(body.Company ?? "").trim();
    const interestedProduct = String(body.InterestedProduct ?? "").trim();
    const customerType = body.CustomerType === "B2B" ? "B2B" : body.CustomerType === "B2C" ? "B2C" : "";

    if (name.length < 2 || name.length > 80) return NextResponse.json({ success: false, error: "שם לא תקין" }, { status: 400 });
    if (!emailPattern.test(email) || email.length > 160) return NextResponse.json({ success: false, error: "אימייל לא תקין" }, { status: 400 });
    if (!customerType) return NextResponse.json({ success: false, error: "יש לבחור סוג לקוח" }, { status: 400 });
    if (customerType === "B2B" && (company.length < 2 || company.length > 120)) return NextResponse.json({ success: false, error: "שם חברה לא תקין" }, { status: 400 });
    if (company.length > 120) return NextResponse.json({ success: false, error: "שם חברה לא תקין" }, { status: 400 });
    if (interestedProduct.length > 160) return NextResponse.json({ success: false, error: "שם מוצר לא תקין" }, { status: 400 });

    const apiUrl = process.env.ERP_API_URL;
    if (!apiUrl) return NextResponse.json({ success: false, error: "שירות הלידים אינו מוגדר" }, { status: 500 });

    const upstream = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create",
        table: "Leads",
        payload: { Name: name, Email: email, Company: company || "לקוח פרטי", CustomerType: customerType, InterestedProduct: interestedProduct, Status: "New" },
      }),
      cache: "no-store",
    });
    const result = await upstream.json();
    if (!upstream.ok || !result.success) {
      return NextResponse.json({ success: false, error: result.error || "שירות הלידים דחה את הבקשה" }, { status: 502 });
    }
    return NextResponse.json({ success: true, data: result.data ?? null });
  } catch {
    return NextResponse.json({ success: false, error: "בקשה לא תקינה" }, { status: 400 });
  }
}
