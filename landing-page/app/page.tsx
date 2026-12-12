"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

type CustomerType = "B2C" | "B2B";
type FormState = { Name: string; Email: string; Company: string; CustomerType: CustomerType; InterestedProduct: string };
type Product = { id: string; name: string; category: string; price: number; description: string; inStock: boolean; stockQuantity?: number; imageUrl?: string; imageCredit?: string; imageCreditUrl?: string };
type AccessibilitySettings = { largeText: boolean; highContrast: boolean; grayscale: boolean; underlineLinks: boolean; reducedMotion: boolean };
type CartItem = { product: Product; quantity: number };
type CheckoutForm = { name: string; email: string; phone: string; address: string; city: string; postalCode: string; paymentMethod: "card" | "bank_transfer"; cardName: string; cardNumber: string; cardExpiry: string; cardCvv: string };

const initialForm: FormState = { Name: "", Email: "", Company: "לקוח פרטי", CustomerType: "B2C", InterestedProduct: "" };
const initialAccessibility: AccessibilitySettings = { largeText: false, highContrast: false, grayscale: false, underlineLinks: false, reducedMotion: false };
const initialCheckout: CheckoutForm = { name: "", email: "", phone: "", address: "", city: "", postalCode: "", paymentMethod: "card", cardName: "", cardNumber: "", cardExpiry: "", cardCvv: "" };
const telegramSupportUrl = "/telegram";

const categoryLabels: Record<string, string> = {
  "Kitchen Appliances": "מכשירי מטבח",
  "Home Entertainment": "בידור ביתי",
  "Climate Control": "אקלים ומיזוג",
  "Major Appliances": "מכשירי חשמל גדולים",
  "Laundry Appliances": "כביסה וייבוש",
  "Cleaning Appliances": "ניקיון הבית",
  "Smart Home": "בית חכם",
  "Cooking Appliances": "בישול ואפייה",
  "Coffee Appliances": "קפה ומשקאות",
  "Garment Care": "טיפוח הבגדים",
  "Home Appliances": "מוצרי בית",
};

const categoryImages: Record<string, string> = {
  "Kitchen Appliances": "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80",
  "Home Entertainment": "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=900&q=80",
  "Climate Control": "https://images.unsplash.com/photo-1545259741-2ea3ebf61fa1?auto=format&fit=crop&w=900&q=80",
  "Major Appliances": "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=900&q=80",
  "Laundry Appliances": "https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=900&q=80",
  "Cleaning Appliances": "https://images.unsplash.com/photo-1558317374-067fb5f30001?auto=format&fit=crop&w=900&q=80",
  "Smart Home": "https://images.unsplash.com/photo-1558008258-3256797b43f3?auto=format&fit=crop&w=900&q=80",
  "Cooking Appliances": "https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=900&q=80",
  "Coffee Appliances": "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80",
  "Garment Care": "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=80",
  "Home Appliances": "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80",
};

const fallbackProductImage = "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=900&q=80";

const productIllustration = (product: Product) => {
  const seed = [...product.name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const hue = seed % 360;
  const title = product.name.replace(/&/g, "&amp;").slice(0, 28);
  const category = (categoryLabels[product.category] ?? product.category).replace(/&/g, "&amp;");
  const iconByCategory: Record<string, string> = {
    "Kitchen Appliances": "KITCHEN",
    "Home Entertainment": "TV",
    "Climate Control": "AIR",
    "Major Appliances": "HOME",
    "Laundry Appliances": "WASH",
    "Cleaning Appliances": "CLEAN",
    "Smart Home": "SMART",
    "Cooking Appliances": "COOK",
    "Coffee Appliances": "COFFEE",
    "Garment Care": "CARE",
    "Home Appliances": "HOME",
  };
  const icon = iconByCategory[product.category] ?? "ES";
  const name = product.name.toLowerCase();
  let deviceMarkup = `<rect x="220" y="150" width="460" height="330" rx="44" fill="#fff" stroke="hsl(${hue} 42% 32%)" stroke-width="12"/><rect x="260" y="195" width="380" height="170" rx="24" fill="hsl(${hue} 36% 22%)"/><circle cx="450" cy="280" r="62" fill="hsl(${hue} 72% 58%)" opacity=".9"/><text x="450" y="295" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="700" fill="#fff">${icon}</text><rect x="315" y="410" width="270" height="26" rx="13" fill="hsl(${hue} 42% 32%)" opacity=".72"/>`;
  if (name.includes("refrigerator") || name.includes("freezer")) {
    deviceMarkup = `<rect x="300" y="92" width="300" height="390" rx="28" fill="#fff" stroke="hsl(${hue} 42% 32%)" stroke-width="12"/><path d="M315 280h270" stroke="hsl(${hue} 42% 32%)" stroke-width="10"/><rect x="340" y="150" width="18" height="90" rx="9" fill="hsl(${hue} 42% 32%)"/><rect x="542" y="310" width="18" height="90" rx="9" fill="hsl(${hue} 42% 32%)"/><circle cx="450" cy="205" r="54" fill="hsl(${hue} 72% 58%)" opacity=".9"/><text x="450" y="218" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#fff">COLD</text>`;
  } else if (name.includes("fan") || name.includes("air conditioner") || name.includes("dehumidifier") || name.includes("heater")) {
    deviceMarkup = `<rect x="360" y="120" width="180" height="350" rx="88" fill="#fff" stroke="hsl(${hue} 42% 32%)" stroke-width="12"/><circle cx="450" cy="265" r="92" fill="hsl(${hue} 36% 22%)"/><circle cx="450" cy="265" r="18" fill="hsl(${hue} 72% 58%)"/><path d="M450 247c-60-95 45-100 28-8-8 43-28 35-28 8ZM468 265c95-60 100 45 8 28-43-8-35-28-8-28ZM450 283c60 95-45 100-28 8 8-43 28-35 28-8ZM432 265c-95 60-100-45-8-28 43 8 35 28 8 28Z" fill="hsl(${hue} 72% 58%)"/><rect x="410" y="420" width="80" height="18" rx="9" fill="hsl(${hue} 42% 32%)"/>`;
  } else if (name.includes("tv") || name.includes("soundbar") || name.includes("speaker") || name.includes("streaming")) {
    deviceMarkup = `<rect x="170" y="155" width="560" height="265" rx="26" fill="#fff" stroke="hsl(${hue} 42% 32%)" stroke-width="12"/><rect x="205" y="190" width="490" height="190" rx="16" fill="hsl(${hue} 36% 22%)"/><circle cx="450" cy="285" r="56" fill="hsl(${hue} 72% 58%)" opacity=".9"/><text x="450" y="298" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="#fff">${icon}</text><path d="M390 450h120M450 420v30" stroke="hsl(${hue} 42% 32%)" stroke-width="14" stroke-linecap="round"/>`;
  } else if (name.includes("vacuum") || name.includes("mop") || name.includes("cleaner")) {
    deviceMarkup = `<circle cx="450" cy="290" r="150" fill="#fff" stroke="hsl(${hue} 42% 32%)" stroke-width="12"/><circle cx="450" cy="290" r="98" fill="hsl(${hue} 36% 22%)"/><circle cx="450" cy="290" r="34" fill="hsl(${hue} 72% 58%)"/><path d="M420 150h60l22 44H398z" fill="hsl(${hue} 72% 58%)" opacity=".88"/><path d="M330 425h240" stroke="hsl(${hue} 42% 32%)" stroke-width="14" stroke-linecap="round"/>`;
  } else if (name.includes("washing") || name.includes("dryer")) {
    deviceMarkup = `<rect x="255" y="120" width="390" height="350" rx="30" fill="#fff" stroke="hsl(${hue} 42% 32%)" stroke-width="12"/><circle cx="450" cy="315" r="112" fill="hsl(${hue} 36% 22%)" stroke="hsl(${hue} 72% 58%)" stroke-width="16"/><circle cx="450" cy="315" r="64" fill="hsl(${hue} 72% 58%)" opacity=".35"/><rect x="305" y="165" width="180" height="28" rx="14" fill="hsl(${hue} 42% 32%)"/><circle cx="570" cy="178" r="17" fill="hsl(${hue} 72% 58%)"/>`;
  } else if (name.includes("coffee") || name.includes("espresso") || name.includes("kettle")) {
    deviceMarkup = `<rect x="295" y="170" width="310" height="280" rx="34" fill="#fff" stroke="hsl(${hue} 42% 32%)" stroke-width="12"/><rect x="350" y="220" width="200" height="100" rx="18" fill="hsl(${hue} 36% 22%)"/><path d="M365 360h170M390 360v52M510 360v52" stroke="hsl(${hue} 42% 32%)" stroke-width="18" stroke-linecap="round"/><circle cx="450" cy="270" r="30" fill="hsl(${hue} 72% 58%)"/><path d="M560 240c70 0 70 90 0 90" fill="none" stroke="hsl(${hue} 42% 32%)" stroke-width="12"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 700">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="hsl(${hue} 42% 96%)"/><stop offset="1" stop-color="hsl(${(hue + 42) % 360} 58% 88%)"/></linearGradient></defs>
    <rect width="900" height="700" rx="36" fill="url(#bg)"/>
    <circle cx="735" cy="135" r="92" fill="hsl(${hue} 68% 55% / .18)"/>
    <circle cx="160" cy="580" r="150" fill="hsl(${(hue + 55) % 360} 70% 58% / .12)"/>
    ${deviceMarkup}
    <text x="450" y="555" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="#102a43">${title}</text>
    <text x="450" y="603" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" fill="#486581">${category}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

// Every catalog item gets its own stable image URL. The lock value keeps
// LoremFlickr from returning the same photo for adjacent products while the
// keywords keep the image visually related to the product category.
const productImages: Record<string, string> = {
  "35L Toaster Oven": "https://loremflickr.com/900/700/toaster,oven?lock=101",
  "2.1 Channel Soundbar": "https://loremflickr.com/900/700/soundbar,speaker?lock=102",
  "Digital Tower Fan": "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=900&q=80",
  "400L Bottom-Freezer Refrigerator": "https://loremflickr.com/900/700/refrigerator,kitchen?lock=104",
  "4K Streaming Media Player": "https://loremflickr.com/900/700/streaming,media-player?lock=105",
  "65-inch QLED Smart TV": "https://loremflickr.com/900/700/qled,smart-tv?lock=106",
  "8kg Condenser Tumble Dryer": "https://loremflickr.com/900/700/tumble-dryer,laundry?lock=107",
  "Bagless Canister Vacuum": "https://loremflickr.com/900/700/canister-vacuum,cleaning?lock=108",
  "55-inch 4K Smart TV": "https://loremflickr.com/900/700/4k-tv,living-room?lock=109",
  "5L Stand Mixer": "https://loremflickr.com/900/700/stand-mixer,baking?lock=110",
  "10kg Front-Load Washing Machine": "https://loremflickr.com/900/700/washing-machine,laundry?lock=111",
  "1.5L Glass Blender": "https://loremflickr.com/900/700/blender,smoothie?lock=112",
  "Smart Video Doorbell": "https://loremflickr.com/900/700/video-doorbell,smart-home?lock=113",
  "8kg Front-Load Washing Machine": "https://loremflickr.com/900/700/front-load-washer?lock=114",
  "2HP Inverter Air Conditioner": "https://loremflickr.com/900/700/air-conditioner,home?lock=115",
  "6L Digital Air Fryer": "https://loremflickr.com/900/700/air-fryer,kitchen?lock=116",
  "60cm Freestanding Dishwasher": "https://loremflickr.com/900/700/dishwasher,kitchen?lock=117",
  "Wet and Dry Floor Cleaner": "https://loremflickr.com/900/700/floor-cleaner,mop?lock=118",
  "90L Mini Refrigerator": "https://loremflickr.com/900/700/mini-fridge,refrigerator?lock=119",
  "1HP Inverter Air Conditioner": "https://loremflickr.com/900/700/air-conditioning,interior?lock=120",
  "Indoor Wi-Fi Security Camera": "https://loremflickr.com/900/700/security-camera,indoor?lock=121",
  "45cm Slimline Dishwasher": "https://loremflickr.com/900/700/slimline-dishwasher?lock=122",
  "Cordless Stick Vacuum Cleaner": "https://loremflickr.com/900/700/cordless-vacuum?lock=123",
  "9kg Heat Pump Tumble Dryer": "https://loremflickr.com/900/700/heat-pump-dryer?lock=124",
  "6L Digital Slow Cooker": "https://loremflickr.com/900/700/slow-cooker,kitchen?lock=125",
  "60cm Gas Hob": "https://loremflickr.com/900/700/gas-hob,cooktop?lock=126",
  "20L Home Dehumidifier": "https://loremflickr.com/900/700/dehumidifier,home?lock=127",
  "Freestanding Electric Cooker": "https://loremflickr.com/900/700/electric-cooker,stove?lock=128",
  "60cm Induction Hob": "https://loremflickr.com/900/700/induction-hob,cooktop?lock=129",
  "Multifunction Food Processor": "https://loremflickr.com/900/700/food-processor,kitchen?lock=130",
  "25L Inverter Microwave Oven": "https://loremflickr.com/900/700/microwave-oven,kitchen?lock=131",
  "2000W Ceramic Space Heater": "https://loremflickr.com/900/700/space-heater,home?lock=132",
  "Automatic Espresso Machine": "https://loremflickr.com/900/700/espresso-machine,coffee?lock=133",
  "1.7L Electric Kettle": "https://loremflickr.com/900/700/electric-kettle,kitchen?lock=134",
  "Hot and Cold Water Dispenser": "https://loremflickr.com/900/700/water-dispenser,home?lock=135",
  "520L Four-Door Refrigerator": "https://loremflickr.com/900/700/french-door-refrigerator?lock=136",
  "Compact Capsule Coffee Machine": "https://loremflickr.com/900/700/capsule-coffee-machine?lock=137",
  "1.8L Rice Cooker": "https://loremflickr.com/900/700/rice-cooker,kitchen?lock=138",
  "Two-Slice Toaster": "https://loremflickr.com/900/700/two-slice-toaster?lock=139",
  "Smart Wi-Fi Speaker": "https://loremflickr.com/900/700/smart-speaker,home?lock=140",
  "25L Digital Microwave Oven": "https://loremflickr.com/900/700/digital-microwave?lock=141",
  "Handheld Garment Steamer": "https://loremflickr.com/900/700/garment-steamer,clothes?lock=142",
  "43-inch 4K Smart TV": "https://loremflickr.com/900/700/smart-tv,television?lock=143",
  "2400W Steam Iron": "https://loremflickr.com/900/700/steam-iron,laundry?lock=144",
  "Robot Vacuum and Mop": "https://loremflickr.com/900/700/robot-vacuum,home?lock=145",
  "Steam Mop": "https://loremflickr.com/900/700/steam-mop,cleaning?lock=146",
  "70L Built-in Electric Oven": "https://loremflickr.com/900/700/built-in-oven,kitchen?lock=147",
  "Smart Wi-Fi Plug Twin Pack": "https://loremflickr.com/900/700/smart-plug,home?lock=148",
  "Sandwich and Panini Maker": "https://loremflickr.com/900/700/panini-maker,kitchen?lock=149",
  "250L Upright Freezer": "https://loremflickr.com/900/700/upright-freezer?lock=150",
};
const ils = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS", maximumFractionDigits: 0 });

export default function Home() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [productsStatus, setProductsStatus] = useState<"loading" | "ready" | "error">("loading");
  const [activeCategory, setActiveCategory] = useState("הכול");
  const [linkedProductId, setLinkedProductId] = useState<string | null>(null);
  const [accessibilityOpen, setAccessibilityOpen] = useState(false);
  const [accessibility, setAccessibility] = useState<AccessibilitySettings>(initialAccessibility);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkout, setCheckout] = useState<CheckoutForm>(initialCheckout);
  const [checkoutStatus, setCheckoutStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [checkoutMessage, setCheckoutMessage] = useState("");
  const [authUser, setAuthUser] = useState<{ name: string; email: string } | null>(null);
  const accessibilityCloseRef = useRef<HTMLButtonElement>(null);
  const accessibilityTriggerRef = useRef<HTMLButtonElement>(null);
  const checkoutIdRef = useRef<string | null>(null);
  const orderSuccessRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/products", { cache: "no-store" })
      .then((response) => response.json())
      .then((result: { success?: boolean; data?: Product[] }) => {
        if (cancelled) return;
        if (!result.success || !Array.isArray(result.data)) throw new Error("Products unavailable");
        setProducts(result.data);
        setProductsStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setProductsStatus("error");
      });
    return () => { cancelled = true; };
  }, []);

  // Sales emails link to /?product=<name>#catalog: show that product and scroll to it.
  useEffect(() => {
    if (productsStatus !== "ready") return;
    const wanted = new URLSearchParams(window.location.search).get("product")?.trim().toLowerCase();
    if (!wanted) return;
    const product = products.find((item) => item.name.trim().toLowerCase() === wanted);
    if (!product) return;
    setActiveCategory("הכול");
    setLinkedProductId(product.id);
    window.requestAnimationFrame(() => document.getElementById(`product-${product.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }, [productsStatus, products]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((result: { authenticated?: boolean; user?: { name: string; email: string } }) => {
        if (cancelled || !result.authenticated || !result.user) return;
        setAuthUser(result.user);
        setCheckout((current) => ({ ...current, email: current.email || result.user!.email }));
        setForm((current) => ({ ...current, Email: current.Email || result.user!.email }));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  async function signOut() {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (response.ok) setAuthUser(null);
  }

  useEffect(() => {
    if (!accessibilityOpen) return;
    accessibilityCloseRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAccessibilityOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [accessibilityOpen]);

  useEffect(() => {
    if (!accessibilityOpen) accessibilityTriggerRef.current?.focus();
  }, [accessibilityOpen]);

  const productCategories = useMemo(() => [
    "הכול",
    ...Array.from(new Set(products.map((product) => product.category))),
  ], [products]);

  const visibleProducts = useMemo(() => (
    activeCategory === "הכול" ? products : products.filter((product) => product.category === activeCategory)
  ), [activeCategory, products]);

  function updateField(field: keyof FormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    if (status !== "idle") {
      setStatus("idle");
      setMessage("");
    }
  }

  function selectCustomerType(customerType: CustomerType) {
    setForm((current) => ({
      ...current,
      CustomerType: customerType,
      Company: customerType === "B2C" ? "לקוח פרטי" : "",
    }));
    if (status !== "idle") {
      setStatus("idle");
      setMessage("");
    }
  }

  function selectProduct(productName: string) {
    setForm((current) => ({ ...current, InterestedProduct: productName }));
    if (status !== "idle") {
      setStatus("idle");
      setMessage("");
    }
  }

  function toggleAccessibility(setting: keyof AccessibilitySettings) {
    setAccessibility((current) => ({ ...current, [setting]: !current[setting] }));
  }

  const accessibilityClassName = [
    accessibility.largeText && "accessibility-large-text",
    accessibility.highContrast && "accessibility-high-contrast",
    accessibility.grayscale && "accessibility-grayscale",
    accessibility.underlineLinks && "accessibility-underline-links",
    accessibility.reducedMotion && "accessibility-reduced-motion",
  ].filter(Boolean).join(" ");

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setMessage("");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || "שליחה נכשלה");
      }
      setForm(initialForm);
      setStatus("success");
      setMessage("תודה, הפרטים התקבלו. נציג יחזור אליכם בהקדם.");
    } catch {
      setStatus("error");
      setMessage("לא הצלחנו לשלוח את הפרטים. נסו שוב בעוד רגע.");
    }
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  function addToCart(product: Product) {
    if (!product.inStock) return;
    setCart((current) => {
      const existing = current.find((item) => item.product.id === product.id);
      if (existing) return current.map((item) => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...current, { product, quantity: 1 }];
    });
  }

  function updateCartQuantity(productId: string, quantity: number) {
    setCart((current) => quantity <= 0 ? current.filter((item) => item.product.id !== productId) : current.map((item) => item.product.id === productId ? { ...item, quantity } : item));
  }

  function openCheckout() {
    if (!cart.length) return;
    setCheckoutStatus("idle");
    setCheckoutMessage("");
    setCheckoutOpen(true);
  }

  function updateCheckout(field: keyof CheckoutForm, value: string) {
    setCheckout((current) => ({ ...current, [field]: value }));
    if (checkoutStatus !== "idle") {
      setCheckoutStatus("idle");
      setCheckoutMessage("");
    }
  }

  async function submitCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cart.length) return;
    checkoutIdRef.current ??= crypto.randomUUID();
    setCheckoutStatus("loading");
    setCheckoutMessage("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkoutId: checkoutIdRef.current,
          customer: { name: checkout.name, email: checkout.email, phone: checkout.phone, address: checkout.address, city: checkout.city, postalCode: checkout.postalCode, paymentMethod: checkout.paymentMethod },
          payment: checkout.paymentMethod === "card" ? { method: "Simulated Card", last4: checkout.cardNumber.replace(/\D/g, "").slice(-4) } : { method: "Bank Transfer" },
          items: cart.map((item) => ({ ProductId: item.product.id, ProductName: item.product.name, Quantity: item.quantity, UnitPrice: item.product.price })),
          total: cartTotal,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "הרכישה לא הושלמה");
      setCheckoutStatus("success");
      setCheckoutMessage(`ההזמנה נקלטה בהצלחה. מספר הזמנה: ${result.data?.orderId ?? "—"}. ${result.data?.stockDeducted ? "המלאי עודכן. " : ""}${result.data?.documentQueued ? `חשבונית ${result.data?.invoiceNumber ?? ""} נשלחה להפקה ותישלח לכתובת ${checkout.email} לאחר יצירתה.` : "החשבונית ממתינה להפקה."}`);
      checkoutIdRef.current = null;
      setCart([]);
      setCheckoutOpen(false);
      orderSuccessRef.current?.showModal();
    } catch (error) {
      setCheckoutStatus("error");
      setCheckoutMessage(error instanceof Error ? error.message : "לא הצלחנו להשלים את ההזמנה. נסו שוב.");
    }
  }

  return (
    <main className={`site-page ${accessibilityClassName}`}>
      <a className="skip-link" href="#catalog">דלגו לתוכן המרכזי</a>
      <div className="accessibility-tools">
        <button
          ref={accessibilityTriggerRef}
          className="accessibility-trigger"
          type="button"
          aria-label="פתיחת כלי הנגישות"
          aria-expanded={accessibilityOpen}
          aria-controls="accessibility-panel"
          onClick={() => setAccessibilityOpen((open) => !open)}
        >
          <span aria-hidden="true">◉</span> נגישות
        </button>
        {accessibilityOpen && <section className="accessibility-panel" id="accessibility-panel" aria-label="אפשרויות נגישות">
          <div className="accessibility-panel-header">
            <h2>אפשרויות נגישות</h2>
            <button ref={accessibilityCloseRef} className="accessibility-close" type="button" aria-label="סגירת כלי הנגישות" onClick={() => setAccessibilityOpen(false)}>×</button>
          </div>
          <p className="accessibility-description">בחרו אפשרויות תצוגה והפעלה שנוחות לכם.</p>
          <div className="accessibility-options">
            <button type="button" className={accessibility.largeText ? "accessibility-option active" : "accessibility-option"} aria-pressed={accessibility.largeText} onClick={() => toggleAccessibility("largeText")}>הגדלת טקסט</button>
            <button type="button" className={accessibility.highContrast ? "accessibility-option active" : "accessibility-option"} aria-pressed={accessibility.highContrast} onClick={() => toggleAccessibility("highContrast")}>ניגודיות גבוהה</button>
            <button type="button" className={accessibility.grayscale ? "accessibility-option active" : "accessibility-option"} aria-pressed={accessibility.grayscale} onClick={() => toggleAccessibility("grayscale")}>גווני אפור</button>
            <button type="button" className={accessibility.underlineLinks ? "accessibility-option active" : "accessibility-option"} aria-pressed={accessibility.underlineLinks} onClick={() => toggleAccessibility("underlineLinks")}>הדגשת קישורים</button>
            <button type="button" className={accessibility.reducedMotion ? "accessibility-option active" : "accessibility-option"} aria-pressed={accessibility.reducedMotion} onClick={() => toggleAccessibility("reducedMotion")}>הפחתת תנועה</button>
          </div>
          <button type="button" className="accessibility-reset" onClick={() => setAccessibility(initialAccessibility)}>איפוס אפשרויות</button>
        </section>}
      </div>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="ES Electronics - תחילת הדף">
          <span className="brand-mark">ES</span>
          <span><strong>ES Electronics</strong><small>פתרונות אלקטרוניקה</small></span>
        </a>
        <nav aria-label="ניווט ראשי">
            <a href="#audiences">מי אנחנו</a>
            <a href="#catalog">קטלוג</a>
          <button className="cart-button" type="button" onClick={openCheckout} aria-label={`פתיחת עגלת הקניות, ${cartCount} פריטים`}><span aria-hidden="true">🛒</span> עגלה {cartCount > 0 && <b>{cartCount}</b>}</button>
          <a className="account-link" href="/account">ההזמנות שלי</a>
          {authUser ? <button className="google-login" type="button" onClick={signOut} title={authUser.email}>שלום, {authUser.name || authUser.email} · התנתקות</button> : <a className="google-login" href="/api/auth/google">כניסה עם Google</a>}
          <a className="telegram-link" href={telegramSupportUrl} aria-label="פתיחת שירות הלקוחות ב-Telegram"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21.9 2.6 2.4 10.2c-.8.3-.8 1.5.1 1.8l5.1 1.6 1.6 5.1c.2.8 1.2 1 1.7.4l2.6-3 4.7 3.5c.6.4 1.4.1 1.6-.6l3.4-15.2c.2-.9-.6-1.5-1.3-1.2ZM9.3 13.2l9.2-7.1-7.4 8.4-.2 2.3-1.6-3.6Z" /></svg> שירות ב-Telegram</a>
          <a className="nav-cta" href="#contact">דברו איתנו</a>
        </nav>
      </header>

      <section id="top" className="hero section-shell">
        <div className="hero-copy">
          <p className="eyebrow">ES ELECTRONICS · לבית ולעסק</p>
          <h1>הטכנולוגיה הנכונה לבית ולעסק.</h1>
          <p className="hero-lead">מוצרי חשמל ואלקטרוניקה שנבחרו בקפידה, עם מסלול שירות שמתאים ללקוחות פרטיים ולעסקים.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#contact">קבלו ייעוץ אישי <span aria-hidden="true">←</span></a>
            <a className="text-link" href="#catalog">גלו את הקטלוג שלנו</a>
            <a className="telegram-hero-link" href={telegramSupportUrl}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M21.9 2.6 2.4 10.2c-.8.3-.8 1.5.1 1.8l5.1 1.6 1.6 5.1c.2.8 1.2 1 1.7.4l2.6-3 4.7 3.5c.6.4 1.4.1 1.6-.6l3.4-15.2c.2-.9-.6-1.5-1.3-1.2ZM9.3 13.2l9.2-7.1-7.4 8.4-.2 2.3-1.6-3.6Z" /></svg> שירות לקוחות ב-Telegram</a>
          </div>
          <div className="trust-row" aria-label="יתרונות מרכזיים">
            <span>✓ שירות אישי</span><span>✓ מוצרים מאושרים</span><span>✓ מדיניות ברורה</span>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="glow glow-one" /><div className="glow glow-two" />
          <div className="device-card device-main"><div className="device-screen"><span>ES</span><i /></div><div className="device-foot"><b>Smart living</b><span>חיבור שעובד בשבילכם</span></div></div>
          <div className="floating-card floating-top"><span className="mini-icon">✦</span><div><b>בחירה חכמה</b><small>מוצרים לבית מחובר</small></div></div>
          <div className="floating-card floating-bottom"><span className="signal">◌</span><div><b>שירות אישי</b><small>אנחנו כאן בשבילכם</small></div></div>
        </div>
      </section>

      <section id="audiences" className="audience-section section-shell">
        <div className="section-heading"><p className="eyebrow">שני מסלולים. פתרון אחד.</p><h2>איך נוכל לעזור לכם?</h2><p>בחרו את המסלול שמתאים לכם ונחבר אתכם למענה הנכון.</p></div>
        <div className="audience-grid">
          <article className="audience-card audience-b2c"><span className="audience-label">B2C · לקוחות פרטיים</span><h3>טכנולוגיה שעובדת בשביל הבית</h3><p>בחירת מוצרים לבית, ייעוץ בגובה העיניים ושירות אישי לפני ואחרי הרכישה.</p><a className="button button-primary" href="#contact" onClick={() => selectCustomerType("B2C")}>מצאו את המוצר המתאים <span aria-hidden="true">←</span></a></article>
          <article className="audience-card audience-b2b"><span className="audience-label">B2B · עסקים וארגונים</span><h3>פתרונות שמתקדמים עם העסק</h3><p>אספקה מרוכזת, הצעות מחיר ופתרונות אלקטרוניקה למשרדים, פרויקטים וארגונים.</p><a className="button button-dark" href="#contact" onClick={() => selectCustomerType("B2B")}>קבלו הצעה לעסק <span aria-hidden="true">←</span></a></article>
        </div>
      </section>

      <section id="catalog" className="catalog-section section-shell">
        <div className="catalog-heading">
          <div className="section-heading">
            <p className="eyebrow">הקטלוג שלנו</p>
            <h2>מוצרים שנבחרו לבית אמיתי</h2>
            <p>מגוון מוצרי חשמל ואלקטרוניקה, עם מחירים ברורים ותיאור קצר שיעזור לכם להתחיל לבחור.</p>
          </div>
        </div>

        {productsStatus === "loading" && <div className="catalog-state" role="status">טוענים את הקטלוג…</div>}
        {productsStatus === "error" && <div className="catalog-state catalog-error" role="status">לא הצלחנו לטעון את הקטלוג כרגע. אפשר להשאיר פרטים ונחזור אליכם עם הצעה.</div>}
        {productsStatus === "ready" && <>
          <div className="category-filter" role="tablist" aria-label="סינון לפי קטגוריה">
            {productCategories.map((category) => (
              <button
                className={activeCategory === category ? "filter-pill active" : "filter-pill"}
                key={category}
                type="button"
                role="tab"
                aria-selected={activeCategory === category}
                onClick={() => setActiveCategory(category)}
              >
                {category === "הכול" ? category : (categoryLabels[category] ?? category)}
              </button>
            ))}
          </div>
          <div className="product-grid">
            {visibleProducts.map((product) => (
              <article className={product.id === linkedProductId ? "product-card is-linked" : "product-card"} id={`product-${product.id}`} key={product.id}>
                <div className="product-image-wrap">
                  <a className="product-image-link" href="#contact" aria-label={`קבלת פרטים על ${product.name}`} onClick={() => selectProduct(product.name)}>
                    <img
                      src={product.imageUrl || productIllustration(product)}
                      alt={`תמונה מייצגת של ${product.name}`}
                      loading="lazy"
                      decoding="async"
                      onError={(event) => {
                        event.currentTarget.onerror = null;
                        event.currentTarget.src = productIllustration(product);
                      }}
                    />
                    <span className={product.inStock ? "stock-badge in-stock" : "stock-badge check-stock"}>
                      {product.inStock ? "זמין להזמנה" : "בדיקת זמינות"}
                    </span>
                  </a>
                  {product.imageCredit && <small className="image-credit">{product.imageCreditUrl ? <a href={product.imageCreditUrl} target="_blank" rel="noreferrer">{product.imageCredit}</a> : product.imageCredit}</small>}
                </div>
                <div className="product-body">
                  <span className="product-category">{categoryLabels[product.category] ?? product.category}</span>
                  <h3>{product.name}</h3>
                  <p>{product.description}</p>
                  <div className="product-footer">
                    <strong>{ils.format(product.price)}</strong>
                    <div className="product-actions">
                      <a href="#contact" aria-label={`קבלת פרטים על ${product.name}`} onClick={() => selectProduct(product.name)}>לפרטים <span aria-hidden="true">←</span></a>
                      <button className="add-cart-button" type="button" disabled={!product.inStock} onClick={() => addToCart(product)}>{product.inStock ? "הוספה לעגלה" : "אזל מהמלאי"}</button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>}
      </section>

      <section id="contact" className="contact-section section-shell"><div className="contact-intro"><p className="eyebrow">מתחילים בשיחה</p><h2>רוצים למצוא את הפתרון הנכון?</h2><p>בחרו מסלול, השאירו פרטים ונציג מתאים יחזור אליכם עם תשובה אישית.</p><div className="contact-note"><span>✦</span><p>הפרטים שלכם נשמרים בצורה מאובטחת ומשמשים רק לחזרה אליכם.</p></div><a className="telegram-support-card" href={telegramSupportUrl} target="_blank" rel="noopener noreferrer"><span className="telegram-support-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21.9 2.6 2.4 10.2c-.8.3-.8 1.5.1 1.8l5.1 1.6 1.6 5.1c.2.8 1.2 1 1.7.4l2.6-3 4.7 3.5c.6.4 1.4.1 1.6-.6l3.4-15.2c.2-.9-.6-1.5-1.3-1.2ZM9.3 13.2l9.2-7.1-7.4 8.4-.2 2.3-1.6-3.6Z" /></svg></span><span><strong>צריכים תשובה מהירה?</strong><small>דברו עם שירות הלקוחות שלנו ב-Telegram</small></span><span className="telegram-support-arrow" aria-hidden="true">←</span></a></div><form className="lead-form" onSubmit={submitLead} noValidate><fieldset className="form-field audience-choice"><legend>אני פונה כ־</legend><div className="choice-grid"><label className={form.CustomerType === "B2C" ? "choice selected" : "choice"}><input type="radio" name="CustomerType" value="B2C" checked={form.CustomerType === "B2C"} onChange={() => selectCustomerType("B2C")} /> <span><strong>לקוח פרטי</strong><small>לבית ולמשפחה</small></span></label><label className={form.CustomerType === "B2B" ? "choice selected" : "choice"}><input type="radio" name="CustomerType" value="B2B" checked={form.CustomerType === "B2B"} onChange={() => selectCustomerType("B2B")} /> <span><strong>עסק / ארגון</strong><small>להצעת מחיר ופתרון עסקי</small></span></label></div></fieldset><div className="form-field"><label htmlFor="name">שם מלא</label><input id="name" name="Name" value={form.Name} onChange={(event) => updateField("Name", event.target.value)} placeholder="שמכם המלא" required minLength={2} maxLength={80} /></div><div className="form-field"><label htmlFor="email">אימייל</label><input id="email" name="Email" type="email" value={form.Email} onChange={(event) => updateField("Email", event.target.value)} placeholder="you@example.com" required /></div><div className="form-field"><label htmlFor="company">חברה / ארגון <small>(מתמלא אוטומטית ללקוח פרטי)</small></label><input id="company" name="Company" value={form.Company} onChange={(event) => updateField("Company", event.target.value)} placeholder={form.CustomerType === "B2B" ? "שם החברה או הארגון" : "לקוח פרטי"} readOnly={form.CustomerType === "B2C"} required={form.CustomerType === "B2B"} minLength={2} maxLength={120} /></div><div className="form-field"><label htmlFor="interested-product">מתעניין במוצר</label><input id="interested-product" name="InterestedProduct" value={form.InterestedProduct} placeholder="בחרו מוצר מהקטלוג" readOnly aria-describedby="product-help" /><small id="product-help" className="field-help">השדה מתמלא אוטומטית לאחר לחיצה על „לפרטים” במוצר.</small></div><button className="button button-primary submit-button" type="submit" disabled={status === "loading"}>{status === "loading" ? "שולחים…" : "שלחו לי פרטים  ←"}</button>{message && <p className={`form-message ${status}`} role="status">{message}</p>}</form></section>

      {checkoutOpen && <div className="checkout-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckoutOpen(false); }}>
        <section className="checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
          <div className="checkout-header"><div><p className="eyebrow">רכישה מאובטחת</p><h2 id="checkout-title">העגלה והתשלום</h2></div><button className="checkout-close" type="button" onClick={() => setCheckoutOpen(false)} aria-label="סגירת חלון התשלום">×</button></div>
          <div className="checkout-layout">
            <div className="checkout-items">
              <h3>פריטים בעגלה</h3>
              {cart.map((item) => <div className="checkout-item" key={item.product.id}><div><strong>{item.product.name}</strong><small>{ils.format(item.product.price)} ליחידה</small></div><div className="quantity-control"><button type="button" onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)} aria-label={`הפחתת כמות ${item.product.name}`}>−</button><span>{item.quantity}</span><button type="button" onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)} aria-label={`הגדלת כמות ${item.product.name}`}>+</button></div></div>)}
              <div className="checkout-total"><span>סה״כ לתשלום</span><strong>{ils.format(cartTotal)}</strong></div>
              <p className="checkout-secure-note">פרטי כרטיס אינם נשמרים באתר. החיוב בפועל יבוצע דרך ספק סליקה מאובטח לאחר הגדרת המפתח שלו.</p>
            </div>
            <form className="checkout-form" onSubmit={submitCheckout} noValidate>
              <h3>פרטי משלם ומשלוח</h3>
              <div className="checkout-google-note"><span>✓</span>{authUser ? <span>אתם מחוברים עם Google בכתובת <bdi dir="ltr">{authUser.email}</bdi>. הזמנה עם כתובת זו תופיע באזור האישי שלכם.</span> : <span>אתם ממשיכים כאורחים. אפשר גם להתחבר עם Google כדי לצפות בהזמנות באזור האישי.</span>}</div>
              <div className="form-field"><label htmlFor="checkout-name">שם מלא</label><input id="checkout-name" required minLength={2} value={checkout.name} onChange={(event) => updateCheckout("name", event.target.value)} /></div>
              <div className="checkout-two-col"><div className="form-field"><label htmlFor="checkout-email">אימייל לקבלת חשבונית</label><input id="checkout-email" type="email" required value={checkout.email} onChange={(event) => updateCheckout("email", event.target.value)} /></div><div className="form-field"><label htmlFor="checkout-phone">טלפון</label><input id="checkout-phone" type="tel" required value={checkout.phone} onChange={(event) => updateCheckout("phone", event.target.value)} /></div></div>
              <div className="form-field"><label htmlFor="checkout-address">כתובת</label><input id="checkout-address" required value={checkout.address} onChange={(event) => updateCheckout("address", event.target.value)} /></div>
              <div className="checkout-two-col"><div className="form-field"><label htmlFor="checkout-city">עיר</label><input id="checkout-city" required value={checkout.city} onChange={(event) => updateCheckout("city", event.target.value)} /></div><div className="form-field"><label htmlFor="checkout-postal">מיקוד</label><input id="checkout-postal" inputMode="numeric" value={checkout.postalCode} onChange={(event) => updateCheckout("postalCode", event.target.value)} /></div></div>
              <fieldset className="payment-methods"><legend>אמצעי תשלום</legend><label className={checkout.paymentMethod === "card" ? "payment-option selected" : "payment-option"}><input type="radio" name="paymentMethod" checked={checkout.paymentMethod === "card"} onChange={() => updateCheckout("paymentMethod", "card")} /><span><strong>כרטיס אשראי — סימולציה</strong><small>החיוב מדומה לצורכי פרויקט גמר בלבד</small></span></label><label className={checkout.paymentMethod === "bank_transfer" ? "payment-option selected" : "payment-option"}><input type="radio" name="paymentMethod" checked={checkout.paymentMethod === "bank_transfer"} onChange={() => updateCheckout("paymentMethod", "bank_transfer")} /><span><strong>העברה בנקאית</strong><small>ההזמנה תישמר כמתינה לאישור תשלום</small></span></label></fieldset>
              {checkout.paymentMethod === "card" && <div className="demo-card-fields"><p className="demo-payment-label">טופס חיוב מדומה — אין להזין כרטיס אמיתי</p><div className="form-field"><label htmlFor="card-name">שם על הכרטיס</label><input id="card-name" required value={checkout.cardName} onChange={(event) => updateCheckout("cardName", event.target.value)} /></div><div className="form-field"><label htmlFor="card-number">מספר כרטיס לדוגמה</label><input id="card-number" required inputMode="numeric" pattern="[0-9 ]{13,19}" maxLength={19} placeholder="4242 4242 4242 4242" value={checkout.cardNumber} onChange={(event) => updateCheckout("cardNumber", event.target.value)} /></div><div className="checkout-two-col"><div className="form-field"><label htmlFor="card-expiry">תוקף</label><input id="card-expiry" required placeholder="MM/YY" pattern="(0[1-9]|1[0-2])/[0-9]{2}" maxLength={5} value={checkout.cardExpiry} onChange={(event) => updateCheckout("cardExpiry", event.target.value)} /></div><div className="form-field"><label htmlFor="card-cvv">CVV</label><input id="card-cvv" required inputMode="numeric" pattern="[0-9]{3,4}" maxLength={4} value={checkout.cardCvv} onChange={(event) => updateCheckout("cardCvv", event.target.value)} /></div></div></div>}
              <button className="button button-primary submit-button" type="submit" disabled={checkoutStatus === "loading"}>{checkoutStatus === "loading" ? "שומרים את ההזמנה…" : "המשך לאישור ההזמנה  ←"}</button>
              {checkoutMessage && <p className={`form-message ${checkoutStatus}`} role="status">{checkoutMessage}</p>}
            </form>
          </div>
        </section>
      </div>}

      <dialog ref={orderSuccessRef} className="order-success" aria-labelledby="order-success-title" aria-describedby="order-success-text">
        <span className="order-success-mark" aria-hidden="true">✓</span>
        <h2 id="order-success-title">תתחדש!</h2>
        <p id="order-success-text">ההזמנה התקבלה בהצלחה ותטופל בהקדם, המוצר יישלח בהתאם למדיניות המשלוחים של החברה.</p>
        {checkoutStatus === "success" && <p className="order-success-details">{checkoutMessage}</p>}
        <button className="button button-primary" type="button" autoFocus onClick={() => orderSuccessRef.current?.close()}>סגירה</button>
        <a className="checkout-account-link" href="/account">צפייה בהזמנות ובחשבוניות שלי ←</a>
      </dialog>

      <footer className="site-footer section-shell"><a className="brand" href="#top"><span className="brand-mark">ES</span><span><strong>ES Electronics</strong><small>טכנולוגיה שמרגישה בבית</small></span></a><a className="footer-account-link" href="/account">ההזמנות והחשבוניות שלי</a><a className="footer-account-link" href="/privacy">מדיניות פרטיות</a><p>© {new Date().getFullYear()} ES Electronics. כל הזכויות שמורות.</p></footer>
    </main>
  );
}
