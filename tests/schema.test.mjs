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

test("customer contact data is owner-only and separate from shared trees", () => {
  const { schema: graphql } = schema.transform();
  const contact = graphql.match(/type CustomerContact @model[\s\S]*?\n}/)[0];
  assert.match(contact,/allow: owner, ownerField: "ownerId", identityClaim: "sub"/);
  assert.doesNotMatch(contact,/allow: (public|private|groups)/);
  assert.match(contact,/email: AWSEmail!/);
  assert.match(contact,/phone: String!/);
  assert.doesNotMatch(contact,/address: String!/);
  assert.doesNotMatch(graphql.match(/type Design @model[\s\S]*?\n}/)[0],/email:|phone:|address:/);
});
