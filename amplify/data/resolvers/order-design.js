import { util } from "@aws-appsync/utils";
export function request(ctx) {
  const groups = ctx.identity.groups ?? [];
  if (!ctx.identity.sub || groups.includes("VENDOR")) util.unauthorized();
  return { operation: "GetItem", key: util.dynamodb.toMapValues({ id: ctx.args.designId }), consistentRead: true };
}
export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  if (!ctx.result || ctx.result.owner !== ctx.identity.sub) util.unauthorized();
  ctx.stash.design = ctx.result;
  return ctx.result;
}
