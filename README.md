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

### Testing without a cloud account

Use one browser profile for the whole order. Choose Aarav Mehta, open Pinecone & Co.
under Vendors, enter a fictional address and send a request. Switch profiles by signing out.
Use Pinecone to quote, Aarav to accept and simulate payment, then Pinecone to start and deliver.
Run `npm test` for automated checks.

These are browser-local demo profiles. Anyone using that browser can select them.
Never use real customer details. The address check tests basic format only.
Shared demo links include a snapshot of the tree name and decorations. Recipients still
need access to the same running site. Orders and profiles stay in the original browser.
Use the cloud configuration below for real email verification and shared order data.

### Order notifications

Sign in and use the bell next to the account icon. Each participant sees a history
of requests, quotes and status changes for their orders. Select an update to open
the order, or use **Mark all read**. Read flags are local to each account and browser.
Older orders initially show only their last known status.

In demo mode switch between buyer and vendor in the same browser. AWS mode requires
deploying the updated Order schema and both order resolvers. The active page checks
for updates on sign-in, focus, opening the bell and every 30 seconds while visible.
This uses Amplify Data reads. Test with two separate sessions after deployment.
These notifications appear inside Baubl only. They do not trigger email, SMS or push.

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

## AWS mode (Amplify Gen 2)

The frontend still defaults to local demo mode. The AWS adapter is opt-in; it never silently
falls back to local data when the cloud config fails. The frontend uses Cognito, Amplify Data
(AppSync + DynamoDB), and S3. No independent server is required.

### For the AWS deployment owner

Use an AWS development profile with appropriate deployment permissions and budget controls.
Do not share root credentials, access keys, or real customer details. Use a new sandbox for this
branch: the schema changes split drafts from public designs and use Cognito sub for ownership.
Existing cloud data needs a migration if there is any.

```bash
npm install
npm test
npx tsc --noEmit
npx ampx sandbox --profile YOUR_AWS_PROFILE
```

Keep the sandbox process running until it creates `amplify_outputs.json`. Stop it when appropriate.
In a second terminal, run with AWS data enabled:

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
