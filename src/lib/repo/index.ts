import { orderChanged, type OrderNotice } from "../notifications";
import type { User, CustomerContact, Design, DesignStatus, Order, Placement, Vendor } from "../types";
import { localRepo } from "./local";
import { amplifyRepo } from "./amplify";
import { awsMode } from "../aws-config";

export interface SaveDesignInput {
  id?: string;
  ownerId: string;
  ownerName: string;
  name: string;
  status: DesignStatus;
  placements: Placement[];
}

export type CreateOrderInput = Pick<
  Order,
  | "designId"
  | "designName"
  | "customerId"
  | "customerName"
  | "vendorId"
  | "vendorName"
  | "decorTotal"
  | "makingCharge"
  | "customerNote"
> & { deliveryAddress: string };

/**
 * Everything the UI needs from a backend. `local.ts` implements it on localStorage so the app
 * runs with zero setup; an Amplify (AppSync/DynamoDB) implementation can be dropped in here.
 */
export interface Repo {
  getContact(userId: string): Promise<CustomerContact | null>;
  saveContact(userId: string, input: CustomerContact): Promise<CustomerContact>;

  listDesigns(ownerId: string): Promise<Design[]>;
  getDesign(id: string): Promise<Design | null>;
  saveDesign(input: SaveDesignInput): Promise<Design>;
  /** Renaming is the one edit allowed on a finalised design. */
  renameDesign(id: string, name: string): Promise<Design>;
  deleteDesign(id: string): Promise<void>;

  listVendors(): Promise<Vendor[]>;
  getVendor(id: string): Promise<Vendor | null>;
  getVendorByOwner(ownerId: string): Promise<Vendor | null>;
  saveVendor(vendor: Omit<Vendor, "id"> & { id?: string }): Promise<Vendor>;

  listNotifications(user: User): Promise<OrderNotice[]>;
  listOrdersForCustomer(customerId: string): Promise<Order[]>;
  listOrdersForVendor(vendorId: string): Promise<Order[]>;
  getOrder(id: string): Promise<Order | null>;
  createOrder(input: CreateOrderInput): Promise<Order>;
  updateOrder(id: string, patch: Partial<Order>): Promise<Order>;
}

const backend = awsMode ? amplifyRepo : localRepo;
function notify(order: Order) {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(orderChanged));
  return order;
}
export const repo: Repo = {
  ...backend,
  async createOrder(input) { return notify(await backend.createOrder(input)); },
  async updateOrder(id, patch) { return notify(await backend.updateOrder(id, patch)); },
};
