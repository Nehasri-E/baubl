#!/usr/bin/env node
/**
 * Creates the demo vendors as REAL Cognito accounts plus their vendor profiles in DynamoDB,
 * so the vendor pages aren't empty and you can sign in as a vendor during the demo.
 *
 * Needs AWS credentials on this machine (aws configure / SSO) with access to Cognito and DynamoDB,
 * and an amplify_outputs.json for the backend you want to seed. Safe to re-run: it skips what exists.
 *
 *   npm install --no-save @aws-sdk/client-cognito-identity-provider @aws-sdk/client-dynamodb
 *   SEED_PASSWORD='Choose-A-Strong-1!' node scripts/seed-vendors.mjs
 *
 * Vendor emails are  <SEED_EMAIL_PREFIX>+<slug>@<SEED_EMAIL_DOMAIN>  (plus-addressing, so they all
 * reach one inbox you control). Defaults: prefix "baubl", domain "example.com" (not deliverable,
 * which is fine: accounts are created pre-verified).
 */
import { readFileSync } from "node:fs";
import {
  AdminAddUserToGroupCommand,
  AdminCreateUserCommand,
  AdminGetUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";
import { DynamoDBClient, PutItemCommand } from "@aws-sdk/client-dynamodb";

const password = process.env.SEED_PASSWORD;
if (!password) {
  console.error("Set SEED_PASSWORD (8+ chars with upper, lower, number and symbol).");
  process.exit(1);
}
const prefix = process.env.SEED_EMAIL_PREFIX ?? "baubl";
const domain = process.env.SEED_EMAIL_DOMAIN ?? "example.com";

const outputs = JSON.parse(readFileSync(process.env.OUTPUTS ?? "amplify_outputs.json", "utf8"));
const region = outputs.auth.aws_region;
const userPoolId = outputs.auth.user_pool_id;
// AppSync API id is the first label of the GraphQL URL; Amplify names tables <Model>-<apiId>-NONE.
const apiId = new URL(outputs.data.url).hostname.split(".")[0];
const vendorTable = `Vendor-${apiId}-NONE`;

const RED_GOLD = ["#c8283f", "#e2a93b", "#f2b63c", "#fbfdfd"];
const ICE = ["#7fc4e8", "#d5dde2", "#fbfdfd", "#4a8fc0"];
const MAXI = ["#c8283f", "#2e7d5b", "#f2b63c", "#d5dde2", "#7fc4e8"];
const WARM = ["#e2a93b", "#c8283f", "#ffd98a"];
const art = (seed, palette) => ({ seed, palette });

const VENDORS = [
  { slug: "pinecone", name: "Pinecone & Co.", tagline: "Classic reds and golds, lights wired by hand.", city: "Bengaluru", phone: "+91 98450 00001", makingCharge: 1200, turnaroundDays: 4,
    portfolio: [["Family tree, 6 ft", art(11, RED_GOLD)], ["Office lobby", art(12, RED_GOLD)], ["Gold-only tabletop", art(13, WARM)]] },
  { slug: "hearth", name: "Hearth & Holly", tagline: "Big, loud, loving trees for big living rooms.", city: "Mumbai", phone: "+91 98200 00002", makingCharge: 1800, turnaroundDays: 6,
    portfolio: [["Maximalist 7 ft", art(21, MAXI)], ["Green and gold", art(22, MAXI)], ["Kids' corner tree", art(23, MAXI)], ["Candy cane special", art(24, RED_GOLD)]] },
  { slug: "frostline", name: "Frostline Studio", tagline: "Icy blues, silver, and a lot of restraint.", city: "New Delhi", phone: "+91 98100 00003", makingCharge: 1500, turnaroundDays: 5,
    portfolio: [["Silver and ice", art(31, ICE)], ["Minimal 5 ft", art(32, ICE)], ["Apartment balcony", art(33, ICE)]] },
  { slug: "tinsel", name: "The Tinsel Shed", tagline: "Fast, friendly, and easy on the wallet.", city: "Kolkata", phone: "+91 98300 00004", makingCharge: 900, turnaroundDays: 3,
    portfolio: [["Park Street classic", art(41, RED_GOLD)], ["Midnight-mass tree", art(42, WARM)]] },
];

const cognito = new CognitoIdentityProviderClient({ region });
const dynamo = new DynamoDBClient({ region });
const attr = (user, key) => user.UserAttributes?.find((a) => a.Name === key)?.Value;

for (const v of VENDORS) {
  const email = `${prefix}+${v.slug}@${domain}`;
  let user;
  try {
    user = await cognito.send(new AdminGetUserCommand({ UserPoolId: userPoolId, Username: email }));
    console.log(`= ${email}: account exists`);
  } catch (e) {
    if (e.name !== "UserNotFoundException") throw e;
    const created = await cognito.send(new AdminCreateUserCommand({
      UserPoolId: userPoolId,
      Username: email,
      MessageAction: "SUPPRESS",
      UserAttributes: [
        { Name: "email", Value: email },
        { Name: "email_verified", Value: "true" },
        { Name: "preferred_username", Value: v.name },
        { Name: "custom:role", Value: "VENDOR" },
      ],
    }));
    await cognito.send(new AdminSetUserPasswordCommand({ UserPoolId: userPoolId, Username: email, Password: password, Permanent: true }));
    user = created.User;
    console.log(`+ ${email}: account created`);
  }
  // Admin-created users skip the post-confirmation trigger, so add the group explicitly.
  await cognito.send(new AdminAddUserToGroupCommand({ UserPoolId: userPoolId, Username: email, GroupName: "VENDOR" }));

  const sub = attr({ UserAttributes: user.UserAttributes ?? user.Attributes }, "sub");
  if (!sub) throw new Error(`No sub returned for ${email}`);

  const now = new Date().toISOString();
  const portfolio = v.portfolio.map(([caption, a], i) => ({ id: `p${i + 1}`, caption, art: a }));
  try {
    await dynamo.send(new PutItemCommand({
      TableName: vendorTable,
      ConditionExpression: "attribute_not_exists(id)",
      Item: {
        id: { S: sub }, owner: { S: sub }, name: { S: v.name }, tagline: { S: v.tagline }, city: { S: v.city },
        email: { S: email }, phone: { S: v.phone },
        makingCharge: { N: String(v.makingCharge) }, turnaroundDays: { N: String(v.turnaroundDays) },
        portfolio: { S: JSON.stringify(portfolio) },
        createdAt: { S: now }, updatedAt: { S: now }, __typename: { S: "Vendor" },
      },
    }));
    console.log(`+ ${v.name}: vendor profile written to ${vendorTable}`);
  } catch (e) {
    if (e.name === "ConditionalCheckFailedException") console.log(`= ${v.name}: vendor profile exists`);
    else throw e;
  }
}
console.log(`\nDone. Sign in with any ${prefix}+<slug>@${domain} address and the SEED_PASSWORD you set.`);
