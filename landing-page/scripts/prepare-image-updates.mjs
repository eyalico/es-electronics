import fs from "node:fs/promises";

const products = [
  ["35L Toaster Oven", "Kitchen Appliances"], ["2.1 Channel Soundbar", "Home Entertainment"], ["Digital Tower Fan", "Climate Control"], ["400L Bottom-Freezer Refrigerator", "Major Appliances"], ["4K Streaming Media Player", "Home Entertainment"], ["65-inch QLED Smart TV", "Home Entertainment"], ["8kg Condenser Tumble Dryer", "Laundry Appliances"], ["Bagless Canister Vacuum", "Cleaning Appliances"], ["55-inch 4K Smart TV", "Home Entertainment"], ["5L Stand Mixer", "Kitchen Appliances"], ["10kg Front-Load Washing Machine", "Laundry Appliances"], ["1.5L Glass Blender", "Kitchen Appliances"], ["Smart Video Doorbell", "Smart Home"], ["8kg Front-Load Washing Machine", "Laundry Appliances"], ["2HP Inverter Air Conditioner", "Climate Control"], ["6L Digital Air Fryer", "Kitchen Appliances"], ["60cm Freestanding Dishwasher", "Major Appliances"], ["Wet and Dry Floor Cleaner", "Cleaning Appliances"], ["90L Mini Refrigerator", "Major Appliances"], ["1HP Inverter Air Conditioner", "Climate Control"], ["Indoor Wi-Fi Security Camera", "Smart Home"], ["45cm Slimline Dishwasher", "Major Appliances"], ["Cordless Stick Vacuum Cleaner", "Cleaning Appliances"], ["9kg Heat Pump Tumble Dryer", "Laundry Appliances"], ["6L Digital Slow Cooker", "Kitchen Appliances"], ["60cm Gas Hob", "Cooking Appliances"], ["20L Home Dehumidifier", "Climate Control"], ["Freestanding Electric Cooker", "Cooking Appliances"], ["60cm Induction Hob", "Cooking Appliances"], ["Multifunction Food Processor", "Kitchen Appliances"], ["25L Inverter Microwave Oven", "Kitchen Appliances"], ["2000W Ceramic Space Heater", "Climate Control"], ["Automatic Espresso Machine", "Coffee Appliances"], ["1.7L Electric Kettle", "Kitchen Appliances"], ["Hot and Cold Water Dispenser", "Home Appliances"], ["520L Four-Door Refrigerator", "Major Appliances"], ["Compact Capsule Coffee Machine", "Coffee Appliances"], ["1.8L Rice Cooker", "Kitchen Appliances"], ["Two-Slice Toaster", "Kitchen Appliances"], ["Smart Wi-Fi Speaker", "Home Entertainment"], ["25L Digital Microwave Oven", "Kitchen Appliances"], ["Handheld Garment Steamer", "Garment Care"], ["43-inch 4K Smart TV", "Home Entertainment"], ["2400W Steam Iron", "Garment Care"], ["Robot Vacuum and Mop", "Cleaning Appliances"], ["Steam Mop", "Cleaning Appliances"], ["70L Built-in Electric Oven", "Cooking Appliances"], ["Smart Wi-Fi Plug Twin Pack", "Smart Home"], ["Sandwich and Panini Maker", "Kitchen Appliances"], ["250L Upright Freezer", "Major Appliances"],
];

const photoResults = JSON.parse(await fs.readFile(new URL("./unsplash-results.json", import.meta.url), "utf8"));
const used = new Set();
const nextByCategory = new Map();
const updates = products.map(([name, category]) => {
  const candidates = photoResults[category] ?? [];
  let index = nextByCategory.get(category) ?? 0;
  let candidate = candidates[index];
  while (candidate && used.has(candidate.id)) candidate = candidates[++index];
  if (!candidate) throw new Error(`No unique Unsplash candidate for ${name}`);
  nextByCategory.set(category, index + 1);
  used.add(candidate.id);
  return { name, category, ...candidate };
});

await fs.writeFile(new URL("./image-updates.json", import.meta.url), JSON.stringify(updates), "utf8");
process.stdout.write(`prepared ${updates.length} unique image assignments`);
