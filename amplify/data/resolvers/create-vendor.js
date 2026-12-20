import { util } from "@aws-appsync/utils";
export function request(ctx) {
  const owner = ctx.identity.sub;
  const name = ctx.args.name.trim();
  if (!owner || !name || name.length > 100) util.error("Invalid vendor name.");
  const now = util.time.nowISO8601();
  return {
    operation: "PutItem",
    key: util.dynamodb.toMapValues({ id: owner }),
    attributeValues: util.dynamodb.toMapValues({ owner, name, email: ctx.args.email, tagline: "", city: "", phone: "", makingCharge: 1000, turnaroundDays: 5, portfolio: "[]", createdAt: now, updatedAt: now, __typename: "Vendor" }),
    condition: { expression: "attribute_not_exists(id)" },
  };
}
export function response(ctx) {
  if (ctx.error) util.error(ctx.error.message, ctx.error.type);
  return ctx.result;
}
