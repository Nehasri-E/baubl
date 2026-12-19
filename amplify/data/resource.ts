import { a, defineData, type ClientSchema } from "@aws-amplify/backend";

/**
 * Mirrors src/lib/types.ts. Placements and portfolio are stored as JSON.
 *
 * Access:
 *  - Design:  owner full access; anyone (incl. guests) can read, which powers shareable links.
 *  - Vendor:  owner full access; everyone can read (public vendor pages).
 *  - Order:   visible to and editable by both the customer and the vendor on that order.
 */
const schema = a.schema({
  Design: a
    .model({
      name: a.string().required(),
      ownerName: a.string().required(),
      status: a.enum(["DRAFT", "FINALISED"]),
      placements: a.json().required(),
      owner: a.string(),
    })
    .authorization((allow) => [
      allow.owner(),
      allow.guest().to(["read"]),
      allow.authenticated().to(["read"]),
    ]),

  Vendor: a
    .model({
      name: a.string().required(),
      tagline: a.string(),
      city: a.string(),
      email: a.string(),
      phone: a.string(),
      makingCharge: a.integer().required(),
      turnaroundDays: a.integer().required(),
      portfolio: a.json(),
      owner: a.string(),
    })
    .authorization((allow) => [
      allow.owner(),
      allow.guest().to(["read"]),
      allow.authenticated().to(["read"]),
    ]),

  Order: a
    .model({
      designId: a.id().required(),
      designName: a.string().required(),
      customerName: a.string().required(),
      vendorId: a.id().required(),
      vendorName: a.string().required(),
      status: a.enum([
        "REQUESTED",
        "QUOTED",
        "ACCEPTED",
        "PAID",
        "IN_PROGRESS",
        "DELIVERED",
        "DECLINED",
        "REJECTED",
        "CANCELLED",
      ]),
      decorTotal: a.integer().required(),
      makingCharge: a.integer().required(),
      quote: a.integer(),
      customerNote: a.string(),
      vendorNote: a.string(),
      deliveryAddress: a.string(),
      paidAt: a.datetime(),
      customerOwner: a.string(),
      vendorOwner: a.string(),
    })
    .authorization((allow) => [
      allow.ownerDefinedIn("customerOwner"),
      allow.ownerDefinedIn("vendorOwner"),
    ]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: { defaultAuthorizationMode: "userPool" },
});
