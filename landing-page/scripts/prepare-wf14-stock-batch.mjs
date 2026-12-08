import { readFileSync, writeFileSync } from "node:fs";

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath) throw new Error("Usage: node prepare-wf14-stock-batch.mjs input.json output.json");

const exported = JSON.parse(readFileSync(inputPath, "utf8"));
const workflow = Array.isArray(exported) ? exported[0] : exported;
if (workflow?.id !== "cErzcW7C40Bxn5NP") throw new Error("Unexpected workflow ID");

function updateCode(name, source) {
  const node = workflow.nodes.find((candidate) => candidate.name === name);
  if (!node || node.type !== "n8n-nodes-base.code") throw new Error(`Missing Code node: ${name}`);
  new Function(source);
  node.parameters.jsCode = source;
}

updateCode("Validate Order Request", `
const input = $input.first().json;
const body = input.body ?? input;
const orderRecordId = String(body.orderRecordId ?? '').trim();
const status = String(body.status ?? body.Status ?? 'Paid').trim();
const rawItems = Array.isArray(body.items) ? body.items : [{ productId: body.productId, productName: body.productName ?? body.ProductName, quantity: body.quantity ?? body.Quantity }];
const fail = (error) => [{ json: { valid: false, error } }];
if (!orderRecordId) return fail('orderRecordId is required');
if (!['Paid', 'Confirmed'].includes(status)) return fail('Order is not approved for stock deduction');
if (!rawItems.length || rawItems.length > 10) return fail('Order must contain 1 to 10 different products');
const items = rawItems.map((item) => ({ productId: String(item.productId ?? item.ProductId ?? '').trim(), productName: String(item.productName ?? item.ProductName ?? '').trim(), quantity: Number(item.quantity ?? item.Quantity) }));
if (items.some((item) => !item.productName || !Number.isInteger(item.quantity) || item.quantity < 1)) return fail('Each item needs a product name and positive integer quantity');
const keys = items.map((item) => item.productId || item.productName);
if (new Set(keys).size !== keys.length) return fail('Duplicate products in order');
return [{ json: { valid: true, orderRecordId, status, items } }];
`.trim());

updateCode("Check Order Status", `
const input = $input.first().json;
const request = $('Validate Order Request').first().json;
const fields = input.fields ?? {};
const orderStatus = String(fields.Status ?? '').trim();
if (orderStatus === 'Stock Deducted') return [{ json: { valid: false, error: 'Stock was already deducted for this order' } }];
if (!['Paid', 'Confirmed'].includes(orderStatus)) return [{ json: { valid: false, error: 'Order is not approved for stock deduction' } }];
return [{ json: { valid: true, orderRecordId: request.orderRecordId, items: request.items } }];
`.trim());

updateCode("Calculate Remaining Stock", `
const input = $input.first().json;
const request = $('Check Order Status').first().json;
const records = input.records ?? [];
const fail = (error) => [{ json: { valid: false, error } }];
const changes = [];
const results = [];
for (const item of request.items) {
  const product = records.find((record) => item.productId ? record.id === item.productId : String(record.fields?.Name ?? '').trim() === item.productName);
  if (!product || String(product.fields?.Name ?? '').trim() !== item.productName) return fail('Product was not found: ' + item.productName);
  const current = product.fields?.StockQuantity;
  if (typeof current !== 'number' || !Number.isInteger(current) || current < 0) return fail('Stock quantity is invalid: ' + item.productName);
  const remaining = current - item.quantity;
  if (remaining < 0) return fail('Insufficient stock: ' + item.productName);
  changes.push({ id: product.id, fields: { StockQuantity: remaining, InStock: remaining > 0 } });
  results.push({ productRecordId: product.id, productName: item.productName, previousStock: current, newStock: remaining });
}
return [{ json: { valid: true, orderRecordId: request.orderRecordId, products: results, productPatchUrl: 'https://api.airtable.com/v0/appERXY5CyzTMHDCO/tbl7KRXIpx68wbr38', productPatchBody: { records: changes }, orderPatchUrl: 'https://api.airtable.com/v0/appERXY5CyzTMHDCO/tblhrXC8jLgGgQRPR/' + encodeURIComponent(request.orderRecordId), orderPatchBody: { fields: { Status: 'Stock Deducted' } } } }];
`.trim());

updateCode("Format Stock Success", `
const result = $('Calculate Remaining Stock').first().json;
return [{ json: { success: true, data: { orderRecordId: result.orderRecordId, products: result.products, status: 'Stock Deducted' }, error: null } }];
`.trim());

const patchNode = workflow.nodes.find((candidate) => candidate.name === "Update Product Stock");
if (!patchNode || patchNode.type !== "n8n-nodes-base.httpRequest") throw new Error("Missing product update node");
patchNode.parameters.url = "={{ $('Calculate Remaining Stock').first().json.productPatchUrl }}";
patchNode.parameters.jsonBody = "={{ JSON.stringify($('Calculate Remaining Stock').first().json.productPatchBody) }}";

writeFileSync(outputPath, JSON.stringify(Array.isArray(exported) ? exported : [workflow], null, 2));
process.stdout.write(`Prepared ${workflow.name} (${workflow.nodes.length} nodes)\n`);
