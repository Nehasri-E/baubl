import { util } from "@aws-appsync/utils";
// Keep this table aligned with src/lib/catalog.ts; prices are estimated INR per decoration.
const PRICES = { "star-gold": 299, "bauble-red": 45, "bauble-gold": 45, "bauble-ice": 45, "bauble-silver": 45, "lights-warm": 180, "candy-cane": 35, "gift-box": 55, "bell-gold": 40 };
export function request(ctx) {
  const design = ctx.stash.design;
  const vendor = ctx.stash.vendor;
  const placements = typeof design.placements === "string" ? JSON.parse(design.placements) : design.placements;
  if (!Array.isArray(placements) || placements.length === 0 || placements.length > 1000) util.error("Invalid tree.");
  let decorTotal = 0;
  for (const p of placements) {
    const price = PRICES[p.decorId];
    if (typeof price !== "number") util.error("Unknown decoration.");
    decorTotal += price;
  }
  const customerNote = (ctx.args.customerNote ?? "").trim();
  const deliveryAddress = (ctx.args.deliveryAddress ?? "").trim();
  if (deliveryAddress.length < 8 || !deliveryAddress.replaceAll(",", " ").includes(" ")) util.error("Include a street and city in the delivery address.");
  if (customerNote.length > 1000 || deliveryAddress.length > 1000) util.error("Note or address too long.");
  const now = util.time.nowISO8601();
  return {
    operation: "PutItem", key: util.dynamodb.toMapValues({ id: util.autoId() }),
    attributeValues: util.dynamodb.toMapValues({
      designId: design.id, designName: design.name, customerName: design.ownerName,
      customerOwner: ctx.identity.sub, vendorId: vendor.id, vendorName: vendor.name, vendorOwner: vendor.owner,
      history: [JSON.stringify({ at: now, status: "REQUESTED" })],
      status: "REQUESTED", decorTotal, makingCharge: vendor.makingCharge,
      customerNote, deliveryAddress, createdAt: now, updatedAt: now, __typename: "Order",
    }),
    condition: { expression: "attribute_not_exists(id)" },
  };
}
export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  return ctx.result;
}
