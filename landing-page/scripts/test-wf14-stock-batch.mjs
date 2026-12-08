import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = JSON.parse(readFileSync(process.argv[2], "utf8"))[0];
const run = (name, input, previous = {}) => {
  const source = workflow.nodes.find((node) => node.name === name)?.parameters.jsCode;
  assert.ok(source, `Missing ${name}`);
  const getPrevious = (nodeName) => ({ first: () => ({ json: previous[nodeName] }) });
  return new Function("$input", "$", source)({ first: () => ({ json: input }) }, getPrevious)[0].json;
};

const request = run("Validate Order Request", {
  body: { orderRecordId: "rec-order", status: "Paid", items: [
    { productId: "rec-fan", productName: "Fan", quantity: 2 },
    { productId: "rec-tv", productName: "TV", quantity: 1 },
  ] },
});
assert.equal(request.valid, true);
assert.equal(request.items.length, 2);

const ready = run("Check Order Status", { fields: { Status: "Paid" } }, { "Validate Order Request": request });
assert.equal(ready.valid, true);
const products = run("Calculate Remaining Stock", { records: [
  { id: "rec-fan", fields: { Name: "Fan", StockQuantity: 5 } },
  { id: "rec-tv", fields: { Name: "TV", StockQuantity: 1 } },
] }, { "Check Order Status": ready });
assert.equal(products.valid, true);
assert.deepEqual(products.productPatchBody.records.map((record) => record.fields.StockQuantity), [3, 0]);
assert.deepEqual(products.productPatchBody.records.map((record) => record.fields.InStock), [true, false]);

const shortage = run("Calculate Remaining Stock", { records: [
  { id: "rec-fan", fields: { Name: "Fan", StockQuantity: 5 } },
  { id: "rec-tv", fields: { Name: "TV", StockQuantity: 0 } },
] }, { "Check Order Status": ready });
assert.equal(shortage.valid, false);
assert.equal(shortage.productPatchBody, undefined);

const repeated = run("Check Order Status", { fields: { Status: "Stock Deducted" } }, { "Validate Order Request": request });
assert.equal(repeated.valid, false);

const duplicate = run("Validate Order Request", { body: { orderRecordId: "rec-order", items: [
  { productId: "rec-fan", productName: "Fan", quantity: 1 },
  { productId: "rec-fan", productName: "Fan", quantity: 1 },
] } });
assert.equal(duplicate.valid, false);
process.stdout.write("WF14 stock batch checks passed\n");
