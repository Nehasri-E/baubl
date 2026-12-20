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

```bash
NEXT_PUBLIC_BAUBL_BACKEND=aws npm run dev
```

On Windows PowerShell, use:
```powershell
$env:NEXT_PUBLIC_BAUBL_BACKEND = "aws"
npm run dev
```

The predev/prebuild script validates the generated outputs and copies the browser-safe AWS
configuration to the public directory. Never insert access credentials or secrets into these files.
The hosting build toggles AWS mode in `amplify.yml`. When AWS mode is disabled, demo data is
used and the public outputs copy is removed.

### Accounts for the demonstration

1. Register a customer and a second test account with real accessible email addresses using the UI.
2. Confirm both emails with the verification codes. All self-service users are customers.
3. In the deployed Cognito user pool, add the second test account to the VENDOR group.
4. Sign out and sign back in as that vendor. Visit Profile to create the vendor's business page,
   add portfolio photos, set a making charge and turnaround.
5. Use separate browsers/private windows for the customer/vendor and use fictional delivery data.

The demo seed accounts/vendors are local-only, not automatically provisioned in AWS mode.
No third-party payment gateway is integrated: checkout explicitly simulates payment. Do not enter
card information or treat demo order status as evidence of payment.

### Data and access design

- Draft records are owner-only. Finalised designs are intentionally public for share links and cannot
  be updated via ordinary CRUD. Only their owner can rename them through the custom resolver.
- Vendor profiles are public; the VENDOR group can create its own profile, while the owner can edit it.
  Uploaded photos are stored in an identity-scoped S3 path; the browser resolves short-lived URLs.
- Orders are readable only by the customer and vendor assigned to that order. Custom AppSync
  mutations derive the parties and initial estimated price from stored data and validate role,
  allowed state transitions, and the last-read timestamp in a conditional DynamoDB update.
- The price map is checked against the frontend catalog by the unit tests. Prices are estimates.
- Generated public finalised designs expose the chosen display name by design. Use a display name
  appropriate for a public share link.

### Live-cloud acceptance test (required before submission)

- Guest can edit locally, cannot save until logged in.
- Customer signup and email confirmation work; sign-out and sign-in recover saved designs.
- Save a draft; confirm a separate user cannot read it. Finalise and open the public viewer
  from a second browser; verify shopping list and name.
- Vendor can create a profile, add and delete a photo, and edit business details. Customer
  sees the uploaded photo in a separate session.
- Customer requests an order. Vendor sees it, quotes; customer accepts, simulates payment;
  vendor starts work and marks delivered. Refresh both sessions between steps.
- Third account cannot read or edit the order; attempt incorrect role transitions or stale quote
  acceptance, and verify rejections from AppSync, not only hidden buttons.
- Check generated GraphQL schema and resolver deployment; check CloudWatch for errors and
  review npm audit findings before public deployment.
- Shut down test resources when finished. Only deploy a branch after the owner reviews costs
  and permissions.

### Current validation

Tests cover resolver request conditions, role restrictions, server-side initial cost derivation,
catalog consistency and schema generation. Build and TypeScript checks were run in a clean
local environment with installed dependencies. The AWS backend itself has not been deployed
or tested against live Cognito, AppSync, DynamoDB or S3. AppSync runtime rules, IAM permissions,
guest mode, CORS, actual cloud data and browser interactions still require deployment tests.
