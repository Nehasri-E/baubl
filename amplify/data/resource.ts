import { a, defineData, type ClientSchema } from "@aws-amplify/backend";

/** Private drafts, deliberately public finalised trees, and participant-only orders.
 * Writes to the Order table go through custom AppSync resolvers, not model CRUD.
 * Cognito sub is used consistently as the stable owner identity.
 */
export const schema = a.schema({
  CustomerContact: a.model({
    ownerId: a.string().required(),
    email: a.email().required(),
    phone: a.string().required(),
    address: a.string(),
  }).identifier(["ownerId"])
    .authorization(allow => [allow.ownerDefinedIn("ownerId").identityClaim("sub")]),

  Draft: a.model({
    name: a.string().required(),
    ownerName: a.string().required(),
    placements: a.json().required(),
    owner: a.string(),
  }).authorization(allow => [allow.owner().identityClaim("sub")]),

  Design: a.model({
    name: a.string().required(),
    ownerName: a.string().required(),
    placements: a.json().required(),
    owner: a.string(),
  }).authorization(allow => [
    allow.owner().identityClaim("sub").to(["create", "read"]),
    allow.guest().to(["read"]),
    allow.authenticated().to(["read"]),
  ]),

  renameFinalDesign: a.mutation().arguments({ id: a.id().required(), name: a.string().required() })
    .returns(a.ref("Design"))
    .authorization(allow => [allow.authenticated()])
    .handler(a.handler.custom({ dataSource: a.ref("Design"), entry: "./resolvers/rename-design.js" })),

  Vendor: a.model({
    name: a.string().required(),
    tagline: a.string(),
    city: a.string(),
    email: a.string(),
    phone: a.string(),
    makingCharge: a.integer().required(),
    turnaroundDays: a.integer().required(),
    portfolio: a.json(),
    owner: a.string().authorization(allow => [allow.guest().to(["read"]), allow.authenticated().to(["read"])]),
  }).authorization(allow => [
    allow.owner().identityClaim("sub").to(["read", "update"]),
    allow.guest().to(["read"]),
    allow.authenticated().to(["read"]),
  ]),

  createVendorProfile: a.mutation().arguments({ name: a.string().required(), email: a.string().required() })
    .returns(a.ref("Vendor"))
    .authorization(allow => [allow.group("VENDOR")])
    .handler(a.handler.custom({ dataSource: a.ref("Vendor"), entry: "./resolvers/create-vendor.js" })),

  Order: a.model({
    designId: a.id().required(),
    designName: a.string().required(),
    customerName: a.string().required(),
    vendorId: a.id().required(),
    vendorName: a.string().required(),
    status: a.enum(["REQUESTED", "QUOTED", "ACCEPTED", "PAID", "IN_PROGRESS", "DELIVERED", "DECLINED", "REJECTED", "CANCELLED"]),
    decorTotal: a.integer().required(),
    makingCharge: a.integer().required(),
    quote: a.integer(),
    customerNote: a.string(),
    vendorNote: a.string(),
    deliveryAddress: a.string(),
    paidAt: a.datetime(),
    history: a.string().array(),
    customerOwner: a.string().required(),
    vendorOwner: a.string().required(),
  }).authorization(allow => [
    allow.ownerDefinedIn("customerOwner").identityClaim("sub").to(["read"]),
    allow.ownerDefinedIn("vendorOwner").identityClaim("sub").to(["read"]),
  ]),

  requestOrder: a.mutation().arguments({
    designId: a.id().required(), vendorId: a.id().required(),
    customerNote: a.string(), deliveryAddress: a.string().required(),
  }).returns(a.ref("Order"))
    .authorization(allow => [allow.authenticated()])
    .handler([
      a.handler.custom({ dataSource: a.ref("Design"), entry: "./resolvers/order-design.js" }),
      a.handler.custom({ dataSource: a.ref("Vendor"), entry: "./resolvers/order-vendor.js" }),
      a.handler.custom({ dataSource: a.ref("Order"), entry: "./resolvers/create-order.js" }),
    ]),

  advanceOrder: a.mutation().arguments({
    id: a.id().required(),
    expectedUpdatedAt: a.datetime().required(),
    status: a.string().required(),
    quote: a.integer(),
    vendorNote: a.string(),
  }).returns(a.ref("Order"))
    .authorization(allow => [allow.authenticated()])
    .handler(a.handler.custom({ dataSource: a.ref("Order"), entry: "./resolvers/advance-order.js" })),
});

export type Schema = ClientSchema<typeof schema>;
export const data = defineData({ schema, authorizationModes: { defaultAuthorizationMode: "userPool" } });
