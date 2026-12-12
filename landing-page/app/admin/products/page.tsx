import { LOW_STOCK_LIMIT, loadProducts, type ProductRow } from "../data";
import ProductsTable from "./ProductsTable";

export default async function ProductsPage() {
  let products: ProductRow[] | null = null;
  try { products = await loadProducts(); } catch { products = null; }

  return <>
    <header className="adm-head">
      <div><p className="adm-eyebrow">מוצרים ומלאי</p><h1>{products ? `${products.length} מוצרים בחנות` : "מוצרים ומלאי"}</h1><p className="adm-lead">{!products ? "כל המוצרים בחנות, עם עדכון מלאי ישיר" : lead(products)}</p></div>
      <div className={`adm-live${products ? "" : " is-down"}`} role="status"><i aria-hidden="true" />{products ? "n8n מחובר · הנתונים עדכניים" : "אין חיבור ל־n8n"}</div>
    </header>
    {products ? <ProductsTable products={products} lowLimit={LOW_STOCK_LIMIT} /> : <section className="adm-card adm-error" role="alert"><h2>לא הצלחנו לטעון מוצרים</h2><p>שרת האוטומציות לא ענה. בדקו שהשרת פעיל ונסו לרענן את הדף.</p></section>}
  </>;
}

function lead(products: ProductRow[]): string {
  const out = products.filter((product) => product.quantity <= 0).length;
  const low = products.filter((product) => product.quantity > 0 && product.quantity <= LOW_STOCK_LIMIT).length;
  if (!out && !low) return "כל המוצרים במלאי תקין.";
  const parts = [out ? `${out} אזלו` : "", low ? `${low} במלאי נמוך` : ""].filter(Boolean).join(" ו־");
  return `${parts}. הם מופיעים ראשונים ברשימה.`;
}
