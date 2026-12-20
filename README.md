# Baubl

Design a Christmas tree in 3D, get a shopping list with Amazon links, or hand the design to a vendor to build.
Built for Winter Hacks 2026 (AWS Builder Center).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

No setup needed: by default the app uses a **local-storage database** and **demo accounts**
(`src/lib/repo/local.ts`, `src/lib/auth.tsx`). Sign in as a customer (Aarav, Meera) or a vendor
(Pinecone & Co., Hearth & Holly, Frostline Studio, The Tinsel Shed) to try both sides of an order.

## Pages

| Route | What |
|---|---|
| `/` | Landing |
| `/playground` | 3D editor. Guests can edit; signing in is needed to save |
| `/design/[id]` | Summary of a finalised tree: Amazon links, cost, share link, give to vendor |
| `/view/[id]` | Read-only 3D viewer (share links, vendor preview) |
| `/vendors`, `/vendors/[id]` | Vendor list and portfolio, request a quote |
| `/orders/[id]` | Quote / accept / pay / build / deliver flow |
| `/checkout/[id]` | Mock checkout (no third party) |
| `/profile` | Customer: designs, drafts, orders. Vendor: portfolio, requests, orders |

Order flow: REQUESTED -> vendor quotes -> QUOTED -> customer accepts -> ACCEPTED -> mock pay -> PAID -> IN_PROGRESS -> DELIVERED.

## Amazon links

`src/lib/catalog.ts` holds the decor catalog. Links are Amazon.in search URLs so they never 404.
Replace `amazonUrl` with exact `/dp/ASIN` links, and set `NEXT_PUBLIC_AMAZON_TAG` for an affiliate tag.

## Deploying on AWS (Amplify Gen 2)

The backend is defined in `amplify/` (Cognito auth with CUSTOMER and VENDOR groups, AppSync + DynamoDB
models for Design, Vendor and Order, and an S3 bucket for portfolio photos).

The backend toolchain is deliberately NOT in the root `package.json`: its bundled dependencies break
`npm ci` (which Amplify Hosting runs). Install it only when you deploy the backend:

```bash
npm install --no-save @aws-amplify/backend @aws-amplify/backend-cli aws-cdk-lib constructs
npx ampx sandbox            # deploys a personal cloud sandbox, writes amplify_outputs.json
```

`amplify.yml` is frontend-only. To also deploy the backend from the pipeline, add a `backend:` phase
with `npx ampx pipeline-deploy --branch $AWS_BRANCH --app-id $AWS_APP_ID` and install the packages above first.

The UI talks to the backend only through the `Repo` interface in `src/lib/repo/index.ts` and the
`useAuth()` hook. To go live, add `src/lib/repo/amplify.ts` implementing `Repo` with
`generateClient<Schema>()`, swap it in `src/lib/repo/index.ts`, and replace the demo sign-in in
`src/lib/auth.tsx` with `aws-amplify/auth`. Host the frontend with Amplify Hosting (`amplify.yml` included).
