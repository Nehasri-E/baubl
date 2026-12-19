import type { Design, Order, Vendor } from "../types";
import type { CreateOrderInput, Repo, SaveDesignInput } from "./index";
import { SEED_VENDORS } from "../seed";
import { generatePlacements } from "../generate";
import { nowIso, uid } from "../ids";

const KEY = "baubl:db:v1";

interface DB {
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
    /* fall through to reseed */
  }
  const db = seedDb();
  write(db);
  return db;
}

function write(db: DB) {
  window.localStorage.setItem(KEY, JSON.stringify(db));
}

/** Clear all local demo data (handy while developing). */
export function resetLocalDb() {
  window.localStorage.removeItem(KEY);
}

const byNewest = <T extends { updatedAt: string }>(a: T, b: T) => b.updatedAt.localeCompare(a.updatedAt);

export const localRepo: Repo = {
  async listDesigns(ownerId) {
    return read().designs.filter((d) => d.ownerId === ownerId).sort(byNewest);
  },
  async getDesign(id) {
    return read().designs.find((d) => d.id === id) ?? null;
  },
  async saveDesign(input: SaveDesignInput) {
    const db = read();
    const t = nowIso();
    const existing = input.id ? db.designs.find((d) => d.id === input.id) : undefined;
    if (existing && existing.status === "FINALISED") {
      throw new Error("Finalised designs can't be edited.");
    }
    const design: Design = {
      id: existing?.id ?? input.id ?? uid(),
      ownerId: input.ownerId,
      ownerName: input.ownerName,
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
    db.designs[i] = { ...db.designs[i], name, updatedAt: nowIso() };
    write(db);
    return db.designs[i];
  },
  async deleteDesign(id) {
    const db = read();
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
    const vendor: Vendor = { ...input, id: input.id ?? uid() };
    db.vendors = [vendor, ...db.vendors.filter((v) => v.id !== vendor.id)];
    write(db);
    return vendor;
  },

  async listOrdersForCustomer(customerId) {
    return read().orders.filter((o) => o.customerId === customerId).sort(byNewest);
  },
  async listOrdersForVendor(vendorId) {
    return read().orders.filter((o) => o.vendorId === vendorId).sort(byNewest);
  },
  async getOrder(id) {
    return read().orders.find((o) => o.id === id) ?? null;
  },
  async createOrder(input: CreateOrderInput) {
    const db = read();
    const t = nowIso();
    const order: Order = { ...input, id: uid(), status: "REQUESTED", createdAt: t, updatedAt: t };
    db.orders.unshift(order);
    write(db);
    return order;
  },
  async updateOrder(id, patch) {
    const db = read();
    const i = db.orders.findIndex((o) => o.id === id);
    if (i < 0) throw new Error("Order not found");
    db.orders[i] = { ...db.orders[i], ...patch, updatedAt: nowIso() };
    write(db);
    return db.orders[i];
  },
};
