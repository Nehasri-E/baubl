import { checkContact, publicName } from "../contact";
import type { CustomerContact, Design, Order, Vendor } from "../types";
import type { CreateOrderInput, Repo, SaveDesignInput } from "./index";
import { SEED_VENDORS } from "../seed";
import { generatePlacements } from "../generate";
import { nowIso, uid } from "../ids";

import { eventsFor, orderNotices } from "../notifications";
import { demoUser } from "../demo-users";
import { decorTotal } from "../catalog";
import { addressError, vendorError } from "../validation";

function owner(id: string) {
  const user = demoUser();
  if (!user || user.id !== id) throw new Error("Sign in as the owner to continue.");
  return user;
}

function participant(db: DB, order: Order) {
  const user = demoUser();
  if (user?.role === "CUSTOMER" && order.customerId === user.id) return "CUSTOMER";
  if (user?.role === "VENDOR" && db.vendors.some(v => v.id === order.vendorId && v.ownerId === user.id)) return "VENDOR";
  return null;
}

const KEY = "baubl:db:v1";

interface DB {
  contacts?: Record<string, CustomerContact>;
  designs: Design[];
  vendors: Vendor[];
  orders: Order[];
}

function seedDb(): DB {
  const t = nowIso();
  const demo: Design = {
    id: "d-demo-cosy",
    ownerId: "u-aarav",
    ownerName: "Aarav Mehta",
    name: "Cosy red and gold",
    status: "FINALISED",
    placements: generatePlacements(7, ["bauble-red", "bauble-gold", "bell-gold", "candy-cane"], 30),
    createdAt: t,
    updatedAt: t,
  };
  return { designs: [demo], vendors: structuredClone(SEED_VENDORS), orders: [] };
}

function read(): DB {
  if (typeof window === "undefined") return { designs: [], vendors: [], orders: [] };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DB;
  } catch {
    throw new Error("Could not read saved data. Check browser storage permissions.");
  }
  const db = seedDb();
  write(db);
  return db;
}

function write(db: DB) {
  try { window.localStorage.setItem(KEY, JSON.stringify(db)); }
  catch { throw new Error("Could not save. Check browser storage or use fewer photos."); }
}

/** Clear all local demo data (handy while developing). */
export function resetLocalDb() {
  window.localStorage.removeItem(KEY);
}

const byNewest = <T extends { updatedAt: string }>(a: T, b: T) => b.updatedAt.localeCompare(a.updatedAt);

export const localRepo: Repo = {
  async getContact(userId) {
    if (owner(userId).role !== "CUSTOMER") throw new Error("Use a customer profile.");
    return read().contacts?.[userId] ?? null;
  },
  async saveContact(userId, input) {
    if (owner(userId).role !== "CUSTOMER") throw new Error("Use a customer profile.");
    const details = checkContact(input);
    const db = read();
    db.contacts = { ...db.contacts, [userId]: details };
    write(db);
    return details;
  },

  async listDesigns(ownerId) {
    owner(ownerId);
    return read().designs.filter((d) => d.ownerId === ownerId).sort(byNewest);
  },
  async getDesign(id) {
    const d = read().designs.find(d => d.id === id);
    return d && (d.status === "FINALISED" || d.ownerId === demoUser()?.id) ? d : null;
  },
  async saveDesign(input: SaveDesignInput) {
    const db = read();
    const t = nowIso();
    const existing = input.id ? db.designs.find((d) => d.id === input.id) : undefined;
    const user = owner(input.ownerId);
    if (!input.name.trim() || input.name.length > 100 || !input.placements.length || input.placements.length > 1000) throw new Error("Check the tree name and decorations.");
    if (existing) owner(existing.ownerId);
    if (existing && existing.status === "FINALISED") {
      throw new Error("Finalised designs can't be edited.");
    }
    const design: Design = {
      id: existing?.id ?? input.id ?? uid(),
      ownerId: input.ownerId,
      ownerName: publicName(user.name),
      name: input.name,
      status: input.status,
      placements: input.placements,
      createdAt: existing?.createdAt ?? t,
      updatedAt: t,
    };
    db.designs = [design, ...db.designs.filter((d) => d.id !== design.id)];
    write(db);
    return design;
  },
  async renameDesign(id, name) {
    const db = read();
    const i = db.designs.findIndex((d) => d.id === id);
    if (i < 0) throw new Error("Design not found");
    owner(db.designs[i].ownerId);
    if (!name.trim() || name.length > 100) throw new Error("Check the tree name.");
    db.designs[i] = { ...db.designs[i], name, updatedAt: nowIso() };
    write(db);
    return db.designs[i];
  },
  async deleteDesign(id) {
    const db = read();
    const design = db.designs.find(d => d.id === id);
    if (!design || design.status !== "DRAFT") throw new Error("Only drafts can be deleted.");
    owner(design.ownerId);
    db.designs = db.designs.filter((d) => d.id !== id);
    write(db);
  },

  async listVendors() {
    return read().vendors;
  },
  async getVendor(id) {
    return read().vendors.find((v) => v.id === id) ?? null;
  },
  async getVendorByOwner(ownerId) {
    return read().vendors.find((v) => v.ownerId === ownerId) ?? null;
  },
  async saveVendor(input) {
    const db = read();
    if (owner(input.ownerId).role !== "VENDOR") throw new Error("Use a vendor profile.");
    const existing = db.vendors.find(v => v.ownerId === input.ownerId);
    if (!input.id && existing) return existing;
    if (input.id && existing?.id !== input.id) throw new Error("Vendor unavailable.");
    const problem = vendorError("Business name", input.name) || vendorError("Contact email", input.email)
      || vendorError("Phone", input.phone) || vendorError("Making charge (₹)", String(input.makingCharge))
      || vendorError("Turnaround (days)", String(input.turnaroundDays));
    if (problem) throw new Error(problem);
    const vendor: Vendor = { ...input, id: input.id ?? uid() };
    db.vendors = [vendor, ...db.vendors.filter((v) => v.id !== vendor.id)];
    write(db);
    return vendor;
  },

  async listNotifications(user) {
    const account = owner(user.id);
    if (account.role === "CUSTOMER") return orderNotices(await this.listOrdersForCustomer(user.id), account.role);
    const vendor = await this.getVendorByOwner(user.id);
    return vendor ? orderNotices(await this.listOrdersForVendor(vendor.id), account.role) : [];
  },
  async listOrdersForCustomer(customerId) {
    owner(customerId);
    return read().orders.filter((o) => o.customerId === customerId).sort(byNewest);
  },
  async listOrdersForVendor(vendorId) {
    const db = read();
    const vendor = db.vendors.find(v => v.id === vendorId);
    if (!vendor || owner(vendor.ownerId).role !== "VENDOR") throw new Error("Use the vendor profile.");
    return db.orders.filter((o) => o.vendorId === vendorId).sort(byNewest);
  },
  async getOrder(id) {
    const db = read();
    const order = db.orders.find(o => o.id === id);
    return order && participant(db, order) ? order : null;
  },
  async createOrder(input: CreateOrderInput) {
    const db = read();
    const t = nowIso();
    const customer = owner(input.customerId);
    const design = db.designs.find(d => d.id === input.designId);
    const vendor = db.vendors.find(v => v.id === input.vendorId);
    if (customer.role !== "CUSTOMER" || !design || design.ownerId !== customer.id || design.status !== "FINALISED" || !vendor)
      throw new Error("Choose your own finalised tree and a vendor.");
    const problem = addressError(input.deliveryAddress);
    if (problem) throw new Error(problem);
    if ((input.customerNote?.length ?? 0) > 1000) throw new Error("Shorten the note.");
    const order: Order = {
      history: [{ at: t, status: "REQUESTED" }],
      id: uid(), status: "REQUESTED", createdAt: t, updatedAt: t,
      customerId: customer.id, customerName: publicName(customer.name), designId: design.id, designName: design.name,
      vendorId: vendor.id, vendorName: vendor.name, makingCharge: vendor.makingCharge,
      decorTotal: decorTotal(design.placements), deliveryAddress: input.deliveryAddress.trim(), customerNote: input.customerNote,
    };
    db.orders.unshift(order);
    write(db);
    return order;
  },
  async updateOrder(id, patch) {
    const db = read();
    const i = db.orders.findIndex((o) => o.id === id);
    if (i < 0) throw new Error("Order not found");
    const old = db.orders[i];
    const role = participant(db, old);
    const status = patch.status;
    const transitions: Partial<Record<Order["status"], Order["status"][]>> = role === "VENDOR" ? {
      REQUESTED: ["QUOTED", "DECLINED"], QUOTED: ["QUOTED"], PAID: ["IN_PROGRESS"], IN_PROGRESS: ["DELIVERED"],
    } : {
      REQUESTED: ["CANCELLED"], QUOTED: ["ACCEPTED", "REJECTED", "CANCELLED"], ACCEPTED: ["PAID", "CANCELLED"],
    };
    if (!role || !status || !transitions[old.status]?.includes(status) || patch.updatedAt !== old.updatedAt)
      throw new Error("Action unavailable. Refresh the order and try again.");
    const updatedAt = new Date(Math.max(Date.now(), Date.parse(old.updatedAt) + 1)).toISOString();
    const next = { ...old, status, updatedAt };
    if (status === "QUOTED") {
      if (!patch.quote || !Number.isSafeInteger(patch.quote) || patch.quote < 1 || patch.quote > 100000000)
        throw new Error("Enter a valid whole rupee amount.");
      next.quote = patch.quote;
    }
    if (status === "QUOTED" || status === "DECLINED") {
      if ((patch.vendorNote?.length ?? 0) > 1000) throw new Error("Shorten the note.");
      next.vendorNote = patch.vendorNote;
    }
    if (status === "PAID") next.paidAt = updatedAt;
    next.history = [...eventsFor(old), { at: updatedAt, status, quote: status === "QUOTED" ? next.quote : undefined }];
    db.orders[i] = next;
    write(db);
    return db.orders[i];
  },
};
