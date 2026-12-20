// Amplify outputs contain resource identifiers, not AWS access keys. Never copy credentials.
import { existsSync, copyFileSync, rmSync, readFileSync } from "node:fs";
import { loadEnvFile } from "node:process";
for (const file of [".env.local", ".env"]) {
  if (existsSync(file)) loadEnvFile(file);
}
const target = "public/amplify_outputs.json";
if (process.env.NEXT_PUBLIC_BAUBL_BACKEND === "aws") {
  if (!existsSync("amplify_outputs.json")) throw new Error("Run ampx sandbox (or generate outputs) before starting AWS mode.");
  const outputs = JSON.parse(readFileSync("amplify_outputs.json", "utf8"));
  if (!outputs.auth || !outputs.data || !outputs.storage) throw new Error("Amplify outputs are missing auth, data or storage.");
  copyFileSync("amplify_outputs.json", target);
} else {
  rmSync(target, { force: true });
}
