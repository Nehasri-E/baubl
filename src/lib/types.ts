/* Shared domain types. Mirrors the Amplify data models in amplify/data/resource.ts */

export type Vec3 = [number, number, number];

export type DecorKind =
  | "star"
  | "bauble"
  | "lights"
  | "candycane"
  | "gift"
  | "bell";

/** One entry in the decor catalog (what the tray shows and what we link to on Amazon). */
export interface DecorItem {
  id: string;
  name: string;
  kind: DecorKind;
  color: string;
  /** Estimated price per piece (or per ring of lights) in INR. */
  price: number;
  /** Search or product URL. Swap for exact product links before launch. */
  amazonUrl: string;
  /** Short note shown under the link in the summary. */
  blurb: string;
  /** Only one allowed on the tree (e.g. the topper). */
  singleton?: boolean;
}

/** One decoration placed on the tree. Positions are in tree-local space (== world space). */
export interface Placement {
  uid: string;
  decorId: string;
  position: Vec3;
  scale: number;
  /** Small random spin so identical items don't look cloned. */
  rotation: number;
}

export type DesignStatus = "DRAFT" | "FINALISED";

export interface Design {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  status: DesignStatus;
  placements: Placement[];
  createdAt: string;
  updatedAt: string;
}

export type Role = "CUSTOMER" | "VENDOR";

export interface CustomerContact {
  email: string;
  phone: string;
  address?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface PortfolioItem {
  id: string;
  caption: string;
  /** Uploaded photo in local demo mode. */
  imageUrl?: string;
  /** Stable S3 object path; resolve a temporary URL when displaying it. */
  storagePath?: string;
  /** Generated illustration used for seed/demo data. */
  art?: { seed: number; palette: string[] };
}

export interface Vendor {
  id: string;
  ownerId: string;
  name: string;
  tagline: string;
  city: string;
  email: string;
  phone: string;
  /** Flat making/assembly/delivery charge in INR, added to the decor cost for a suggested quote. */
  makingCharge: number;
  /** Turnaround in days. */
  turnaroundDays: number;
  portfolio: PortfolioItem[];
  /** Display only. Keep unreadable cloud portfolios untouched. */
  portfolioUnavailable?: boolean;
}

export type OrderStatus =
  | "REQUESTED"
  | "QUOTED"
  | "ACCEPTED"
  | "PAID"
  | "IN_PROGRESS"
  | "DELIVERED"
  | "DECLINED"
  | "REJECTED"
  | "CANCELLED";

export interface Order {
  history?: import("./notifications").OrderEvent[];
  id: string;
  designId: string;
  designName: string;
  customerId: string;
  customerName: string;
  vendorId: string;
  vendorName: string;
  status: OrderStatus;
  /** Decor cost at the time of the request. */
  decorTotal: number;
  /** Vendor's making charge at the time of the request. */
  makingCharge: number;
  /** Price the vendor quoted. Set when status becomes QUOTED. */
  quote?: number;
  customerNote?: string;
  vendorNote?: string;
  deliveryAddress?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}
