// Amplify outputs contain resource identifiers, not AWS access keys. Never copy credentials.
// Copies the generated backend config into public/ so the browser can load it.
import { existsSync, copyFileSync, readFileSync } from "node:fs";

if (!existsSync("amplify_outputs.json")) {
  throw new Error(
    "amplify_outputs.json is missing. Locally run `npx ampx sandbox`; on Amplify Hosting the backend phase of amplify.yml generates it.",
  );
}
const outputs = JSON.parse(readFileSync("amplify_outputs.json", "utf8"));
if (!outputs.auth || !outputs.data || !outputs.storage) {
  throw new Error("Amplify outputs are missing auth, data or storage.");
}
copyFileSync("amplify_outputs.json", "public/amplify_outputs.json");
