import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Run the actual resolver request/response logic outside AWS with a minimal util stub.
// This validates generated conditions, not DynamoDB execution or AppSync runtime compatibility.
const util = {
  error(message) { throw new Error(message); },
  unauthorized() { throw new Error("Unauthorized"); },
  dynamodb: { toMapValues: x => x },
  time: { nowISO8601: () => "2026-12-20T10:00:00.000Z" },
  autoId: () => "new-id",
};
async function resolver(name) {
  const src = readFileSync(new URL(`../amplify/data/resolvers/${name}.js`, import.meta.url),"utf8")
    .replace('import { util } from "@aws-appsync/utils";', "")
    .replaceAll("export function", "function");
  return new Function("util", src + "\nreturn {request,response};")(util);
}
const advance = await resolver("advance-order");
const customer = { sub: "customer", groups: [] };
const vendor = { sub: "vendor", groups: ["VENDOR"] };
const args = { id: "o1", expectedUpdatedAt: "old-version", status: "ACCEPTED" };
test("customer acceptance is conditional on ownership, prior quote, and version", () => {
  const r = advance.request({args, identity: customer});
  assert.equal(r.condition.expressionNames["#actor"], "customerOwner");
  assert.equal(r.condition.expressionValues[":actor"], "customer");
  assert.equal(r.condition.expressionValues[":version"], "old-version");
  assert.equal(r.condition.expressionValues[":s0"], "QUOTED");
  assert.match(r.condition.expression, /updatedAt = :version/);
});
test("vendor cannot accept or simulate payment", () => {
  assert.throws(() => advance.request({args, identity: vendor}), /Unauthorized/);
  assert.throws(() => advance.request({args: {...args,status:"PAID"}, identity: vendor}), /Unauthorized/);
});
test("customer cannot quote, start work or deliver", () => {
  for (const status of ["QUOTED","IN_PROGRESS","DELIVERED"]) assert.throws(() => advance.request({args:{...args,status},identity:customer}), /Unauthorized/);
});
test("vendor quote cannot modify other fields and must be positive", () => {
  assert.throws(() => advance.request({args:{...args,status:"QUOTED",quote:-1},identity:vendor}), /Invalid quote/);
  const r = advance.request({args:{...args,status:"QUOTED",quote:1000,vendorNote:"ok"},identity:vendor});
  assert.deepEqual(r.condition.expressionValues,{":actor":"vendor",":version":"old-version",":s0":"REQUESTED",":s1":"QUOTED"});
  assert.equal(r.update.expressionValues[":quote"],1000);
});
test("simulation can only move an accepted order to paid; timestamp is server-generated", () => {
  const r = advance.request({args:{...args,status:"PAID"},identity:customer});
  assert.equal(r.condition.expressionValues[":s0"], "ACCEPTED");
  assert.match(r.update.expression,/paidAt = :now/);
});
test("order request rejects unrelated designs", async () => {
  const r = await resolver("order-design");
  assert.throws(() => r.response({result:{owner:"other"},identity:customer,stash:{}}), /Unauthorized/);
  assert.throws(() => r.request({args:{designId:"d"},identity:vendor}), /Unauthorized/);
});
test("server derives price and participant identities from stored models", async () => {
  const r = await resolver("create-order");
  const out = r.request({identity:customer,args:{customerNote:"hello",deliveryAddress:"12 Test Lane, Town"},stash:{
    design:{id:"d",name:"Tree",ownerName:"Customer",placements:JSON.stringify([{decorId:"star-gold"},{decorId:"bauble-red"}])},
    vendor:{id:"vendor",owner:"vendor",name:"Vendor",makingCharge:500},
  }});
  assert.equal(out.attributeValues.decorTotal,344);
  assert.equal(out.attributeValues.makingCharge,500);
  assert.equal(out.attributeValues.customerOwner,"customer");
  assert.equal(out.attributeValues.vendorOwner,"vendor");
  assert.equal(out.attributeValues.status,"REQUESTED");
});
test("all catalog IDs and prices match the server resolver table", () => {
  const catalog = readFileSync(new URL("../src/lib/catalog.ts",import.meta.url),"utf8");
  const source = readFileSync(new URL("../amplify/data/resolvers/create-order.js",import.meta.url),"utf8");
  const expected = Object.fromEntries([...catalog.matchAll(/id: "([^"]+)",[\s\S]*?price: (\d+),/g)].map(m=>[m[1],Number(m[2])]));
  const actual = JSON.parse(source.match(/const PRICES = (\{[^}]+\})/)[1]);
  assert.deepEqual(actual,expected);
});

test("cloud order request rejects missing or blank address", async () => {
  const r = await resolver("create-order");
  for (const deliveryAddress of [undefined, "", "   "]) {
    assert.throws(() => r.request({ identity:customer, args:{deliveryAddress}, stash:{
      design:{placements:[{decorId:"star-gold"}]},vendor:{}
    }}), /delivery address/);
  }
});

test("AppSync appends a notification with each conditional transition", async () => {
  const { parseEvents } = await import("../src/lib/notifications.ts");
  const r = advance.request({args: {...args,status:"QUOTED",quote:4200}, identity:vendor});
  assert.match(r.update.expression, /list_append\(if_not_exists\(#history/);
  assert.equal(r.update.expressionNames["#history"],"history");
  assert.deepEqual(parseEvents(r.update.expressionValues[":change"]),
    [{at:util.time.nowISO8601(),status:"QUOTED",quote:4200}]);
  const create = await resolver("create-order");
  const order = create.request({identity:customer,args:{deliveryAddress:"42 Test Lane, City"},
    stash:{design:{placements:[{decorId:"star-gold"}]},vendor:{}}});
  assert.deepEqual(parseEvents(order.attributeValues.history),[{at:util.time.nowISO8601(),status:"REQUESTED"}]);
});
