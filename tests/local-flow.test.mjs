import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { localRepo as repo } from "../src/lib/repo/local.ts";
import { SESSION_KEY } from "../src/lib/demo-users.ts";
import { vendorError } from "../src/lib/validation.ts";

const signIn = id => window.localStorage.setItem(SESSION_KEY, "u-" + id);
beforeEach(() => {
  const data = new Map();
  globalThis.window = { localStorage: { getItem: key => data.get(key), setItem: (key, v) => data.set(key,v) } };
  signIn("aarav");
});

const input = { customerId: "u-aarav", designId: "d-demo-cosy", vendorId: "v-pinecone",
  deliveryAddress: "  42 Sample Lane, Hyderabad  ", decorTotal: 0, makingCharge: 0 };
const move = (o, status, extra = {}) => repo.updateOrder(o.id, { updatedAt: o.updatedAt, status, ...extra });

test("bad addresses and unknown vendors do not create orders", async () => {
  for (const deliveryAddress of [undefined,"","   ","short","123456789","............","a".repeat(1001)]) {
    await assert.rejects(repo.createOrder({...input, deliveryAddress}));
  }
  await assert.rejects(repo.createOrder({...input,vendorId:"missing"}));
  assert.deepEqual(await repo.listOrdersForCustomer(input.customerId), []);
});

test("only the assigned parties can act and an old price cannot be accepted", async () => {
  const o = await repo.createOrder(input);
  assert.equal(o.deliveryAddress,input.deliveryAddress.trim());
  assert.ok(o.decorTotal > 0 && o.makingCharge === 1200);
  await assert.rejects(move(o,"QUOTED",{quote:10}));
  signIn("hearth");
  assert.equal(await repo.getOrder(o.id),null);
  await assert.rejects(move(o,"QUOTED",{quote:100}));
  signIn("pinecone");
  for (const quote of [0,-10,1.2,Infinity]) await assert.rejects(move(o,"QUOTED",{quote}));
  const first = await move(o,"QUOTED",{quote:2000});
  const second = await move(first,"QUOTED",{quote:2100});
  await assert.rejects(move(second,"ACCEPTED"));
  signIn("aarav");
  await assert.rejects(move(first,"ACCEPTED"));
  const accepted = await move(second,"ACCEPTED",{quote:1});
  assert.equal(accepted.quote,2100);
  const paid = await move(accepted,"PAID");
  await assert.rejects(move(paid,"CANCELLED"));
  signIn("pinecone");
  const delivered = await move(await move(paid,"IN_PROGRESS"),"DELIVERED");
  await assert.rejects(move(delivered,"IN_PROGRESS"));
  signIn("aarav");
  assert.equal((await repo.getOrder(o.id)).status,"DELIVERED");
});

test("drafts belong to their creator and finalised trees cannot be erased", async () => {
  const original = await repo.getDesign(input.designId);
  const draft = await repo.saveDesign({...original,id:undefined,status:"DRAFT"});
  signIn("meera");
  assert.equal(await repo.getDesign(draft.id),null);
  await assert.rejects(repo.deleteDesign(draft.id));
  await assert.rejects(repo.renameDesign(draft.id,"Other"));
  await assert.rejects(repo.saveDesign({...draft,ownerId:"u-meera"}));
  signIn("aarav");
  await repo.renameDesign(draft.id,"My tree");
  assert.equal((await repo.getDesign(draft.id)).name,"My tree");
  await repo.deleteDesign(draft.id);
  await assert.rejects(repo.deleteDesign(original.id));
});

test("business settings reject invalid details", () => {
  for (const [key,value] of [["Business name","  "],["Contact email","mail"],["Phone","abc"],["Making charge (₹)","-1"],["Turnaround (days)","1.5"]]) assert.ok(vendorError(key,value));
});

test("shared snapshots contain only the public tree and reject malformed links", async () => {
  const { treeFragment, readTreeFragment } = await import("../src/lib/tree-link.ts");
  const design = await repo.getDesign(input.designId);
  const hash = treeFragment({...design,name:"చెట్టు 🎄"});
  assert.ok(!hash.includes(design.ownerId) && !hash.includes("Aarav"));
  const shared = readTreeFragment(hash);
  assert.equal(shared.name,"చెట్టు 🎄");
  assert.equal(shared.placements.length,design.placements.length);
  assert.equal(readTreeFragment("#tree=%"),null);
  assert.equal(readTreeFragment('#tree=["abc",[["bad",0,0,0,1,1]]]'),null);
  assert.throws(() => treeFragment({...design,status:"DRAFT"}));
});
