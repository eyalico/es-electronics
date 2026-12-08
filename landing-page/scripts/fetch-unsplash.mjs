import fs from "node:fs/promises";

const envText = await fs.readFile(new URL("../.env.local", import.meta.url), "utf8");
const accessKey = envText.match(/^UNSPLASH_ACCESS_KEY=(.+)$/m)?.[1]?.trim();
if (!accessKey) throw new Error("UNSPLASH_ACCESS_KEY is missing");

const categories = [
  ["Kitchen Appliances", "kitchen appliances countertop appliance"],
  ["Home Entertainment", "home entertainment television soundbar speaker"],
  ["Climate Control", "home fan air conditioner dehumidifier heater"],
  ["Major Appliances", "home appliance refrigerator dishwasher freezer"],
  ["Laundry Appliances", "washing machine tumble dryer laundry appliance"],
  ["Cleaning Appliances", "vacuum cleaner floor cleaner mop"],
  ["Smart Home", "smart home camera doorbell smart plug"],
  ["Cooking Appliances", "oven stove induction hob cooking appliance"],
  ["Coffee Appliances", "coffee machine espresso coffee maker"],
  ["Garment Care", "clothes iron garment steamer"],
  ["Home Appliances", "home water dispenser appliance"],
];

const result = {};
for (const [category, query] of categories) {
  const url = new URL("https://api.unsplash.com/search/photos");
  url.searchParams.set("query", query);
  url.searchParams.set("per_page", "30");
  url.searchParams.set("orientation", "landscape");
  url.searchParams.set("content_filter", "high");
  const response = await fetch(url, { headers: { Authorization: `Client-ID ${accessKey}`, "Accept-Version": "v1" } });
  if (!response.ok) throw new Error(`Unsplash ${response.status} for ${category}`);
  const payload = await response.json();
  result[category] = (payload.results ?? []).map((photo) => ({
    id: photo.id,
    imageUrl: `${photo.urls?.regular ?? photo.urls?.small}&auto=format&fit=crop&w=900&q=82`,
    credit: `Photo by ${photo.user?.name ?? "Unsplash creator"} on Unsplash`,
    creditUrl: `${photo.user?.links?.html ?? "https://unsplash.com"}?utm_source=es_electronics&utm_medium=referral`,
  })).filter((photo) => photo.imageUrl);
}

await fs.writeFile(new URL("./unsplash-results.json", import.meta.url), JSON.stringify(result), "utf8");
process.stdout.write(`saved ${Object.values(result).flat().length} candidates`);
