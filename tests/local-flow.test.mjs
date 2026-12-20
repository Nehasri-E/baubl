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

test("customer contact details require email and phone, but address is optional", async () => {
  const id = input.customerId;
  const contact = { email: " test@example.com ", phone: "+91 98765 43210" };
  for (const patch of [{email:""}, {email:"invalid"}, {phone:""}, {phone:"12345"},
      {phone:"abc1234567890"}, {address:"bad"}]) {
    await assert.rejects(repo.saveContact(id, {...contact, ...patch}));
  }
  assert.equal(await repo.getContact(id), null);
  await repo.saveContact(id, contact);
  assert.deepEqual(await repo.getContact(id), {email:"test@example.com", phone:contact.phone, address:""});
  await repo.saveContact(id, {...contact, address:"42 Test Road, Town"});
  await assert.rejects(repo.createOrder({...input, deliveryAddress:""}));
  const order = await repo.createOrder(input);
  assert.equal(order.deliveryAddress, input.deliveryAddress.trim());
  assert.equal((await repo.getContact(id)).address,"42 Test Road, Town");
  assert.ok(!JSON.stringify(order).includes(contact.phone));
  signIn("meera");
  assert.equal(await repo.getContact("u-meera"), null);
  await assert.rejects(repo.getContact(id));
  await assert.rejects(repo.saveContact(id, contact));
  signIn("pinecone");
  await assert.rejects(repo.getContact(id));
  await assert.rejects(repo.saveContact("u-pinecone", contact));
  signIn("aarav");
  await repo.saveContact(id,{...contact, address:"   "});
  assert.equal((await repo.getContact(id)).address, "");
});

test("old email display names stay out of public bylines", async () => {
  const { publicName } = await import("../src/lib/contact.ts");
  assert.equal(publicName("person@example.com"), "Baubl designer");
  assert.equal(publicName("Test Person"), "Test Person");
});

test("both participants see event history including revised quotes and cancellations", async () => {
  const notices = id => repo.listNotifications({id:"u-"+id});
  const order = await repo.createOrder(input);
  assert.equal((await notices("aarav"))[0].title, "Request sent");
  signIn("pinecone");
  assert.equal((await notices("pinecone"))[0].title, "New order request");
  const first = await move(order, "QUOTED", {quote: 1800});
  const second = await move(first, "QUOTED", {quote: 2400});
  await assert.rejects(move(first, "QUOTED", {quote: 2600}));
  signIn("aarav");
  await move(second, "CANCELLED");
  const items = await notices("aarav");
  assert.equal(items.length, 4);
  assert.equal(new Set(items.map(i => i.id)).size, 4);
  assert.match(items[1].title, /Quote revised.*2,400/);
  assert.match(items[2].title, /Quote received.*1,800/);
  assert.ok(!JSON.stringify(items).includes("Sample Lane"));
  signIn("pinecone");
  assert.equal((await notices("pinecone"))[0].title,"Customer cancelled the order");
  signIn("meera");
  assert.deepEqual(await notices("meera"), []);
  await assert.rejects(notices("aarav"));
  signIn("hearth");
  assert.deepEqual(await notices("hearth"), []);
});

test("orders from before notification tracking show their current status", async () => {
  const { orderNotices } = await import("../src/lib/notifications.ts");
  const order = await repo.createOrder(input);
  delete order.history;
  assert.equal(orderNotices([order], "VENDOR")[0].title,"New order request");
});
