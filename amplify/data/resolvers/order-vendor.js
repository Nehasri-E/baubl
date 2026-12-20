import { util } from "@aws-appsync/utils";
export function request(ctx) {
  return { operation: "GetItem", key: util.dynamodb.toMapValues({ id: ctx.args.vendorId }), consistentRead: true };
}
export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  if (!ctx.result || !ctx.result.owner || ctx.result.id !== ctx.result.owner || ctx.result.owner === ctx.identity.sub || ctx.result.makingCharge < 0 || ctx.result.makingCharge > 100000000) util.error("Vendor unavailable.");
  ctx.stash.vendor = ctx.result;
  return ctx.result;
}
