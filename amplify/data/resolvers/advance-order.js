import { util } from "@aws-appsync/utils";

// A single conditional update validates actor, current status and the version read by the caller.
// This prevents two browsers from accepting or overwriting an outdated quote.
export function request(ctx) {
  const { id, status, expectedUpdatedAt, quote, vendorNote } = ctx.args;
  const sub = ctx.identity.sub;
  const vendor = (ctx.identity.groups ?? []).includes("VENDOR");
  if (!sub) util.unauthorized();
  const rules = vendor ? {
    QUOTED: ["REQUESTED", "QUOTED"], DECLINED: ["REQUESTED"],
    IN_PROGRESS: ["PAID"], DELIVERED: ["IN_PROGRESS"],
  } : {
    ACCEPTED: ["QUOTED"], REJECTED: ["QUOTED"], CANCELLED: ["REQUESTED", "QUOTED", "ACCEPTED"],
    PAID: ["ACCEPTED"],
  };
  const allowed = rules[status];
  if (!Array.isArray(allowed)) util.unauthorized();
  const now = util.time.nowISO8601();
  const updates = { ":status": status, ":now": now };
  let expression = "SET #status = :status, updatedAt = :now";
  if (status === "QUOTED") {
    if (typeof quote !== "number" || quote <= 0 || quote > 100000000) util.error("Invalid quote.");
    updates[":quote"] = quote;
    expression += ", quote = :quote";
  }
  if (status === "QUOTED" || status === "DECLINED") {
    const note = (vendorNote ?? "").trim();
    if (note.length > 1000) util.error("Note too long.");
    updates[":note"] = note;
    expression += ", vendorNote = :note";
  }
  // Simulation only. No actual payment request is made or verified.
  if (status === "PAID") expression += ", paidAt = :now";
  // Append atomically. A failed version or role check must not create a notification.
  const event = status === "QUOTED" ? { at: now, status, quote } : { at: now, status };
  updates[":change"] = [JSON.stringify(event)];
  updates[":empty"] = [];
  expression += ", #history = list_append(if_not_exists(#history, :empty), :change)";
  const conditions = { ":actor": sub, ":version": expectedUpdatedAt };
  const states = [];
  for (const state of allowed) {
    const key = ":s" + states.length;
    conditions[key] = state;
    states.push(key);
  }
  return {
    operation: "UpdateItem", key: util.dynamodb.toMapValues({ id }),
    update: { expression, expressionNames: { "#status": "status", "#history": "history" }, expressionValues: util.dynamodb.toMapValues(updates) },
    condition: {
      expression: "#actor = :actor AND updatedAt = :version AND #status IN (" + states.join(", ") + ")",
      expressionNames: { "#actor": vendor ? "vendorOwner" : "customerOwner", "#status": "status" },
      expressionValues: util.dynamodb.toMapValues(conditions),
    },
  };
}
export function response(ctx) {
  if (ctx.error) util.error("Order changed or action not permitted. Refresh and try again.", ctx.error.type);
  return ctx.result;
}
