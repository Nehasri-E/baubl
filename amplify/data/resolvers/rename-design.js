import { util } from "@aws-appsync/utils";
export function request(ctx) {
  const name = ctx.args.name.trim();
  if (!name || name.length > 100 || !ctx.identity.sub) util.error("Invalid design name or identity.");
  return {
    operation: "UpdateItem", key: util.dynamodb.toMapValues({ id: ctx.args.id }),
    update: { expression: "SET #name = :name, updatedAt = :now", expressionNames: { "#name": "name" }, expressionValues: util.dynamodb.toMapValues({ ":name": name, ":now": util.time.nowISO8601() }) },
    condition: { expression: "#owner = :owner", expressionNames: { "#owner": "owner" }, expressionValues: util.dynamodb.toMapValues({ ":owner": ctx.identity.sub }) },
  };
}
export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  return ctx.result;
}
