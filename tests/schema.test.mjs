import { test } from "node:test";
import assert from "node:assert/strict";
const { schema } = await import("../amplify/data/resource.ts");
test("schema compiles and grants only order read permissions to participants", () => {
  const { schema: graphql, jsFunctions } = schema.transform();
  const order = graphql.match(/type Order @model[\s\S]*?\n}/)[0];
  assert.match(order, /ownerField: "customerOwner"/);
  assert.match(order, /ownerField: "vendorOwner"/);
  assert.doesNotMatch(order, /operations: \[[^\]]*(update|create|delete)/);
  assert.match(graphql, /type Draft @model @auth\(rules: \[\{allow: owner/);
  assert.match(graphql, /requestOrder\(/);
  assert.match(graphql, /advanceOrder\(/);
  assert.ok(jsFunctions);
});
