/** Explicit opt-in; a broken AWS config must never silently fall back to demo data. */
import { Amplify, type ResourcesConfig } from "aws-amplify";

export const awsMode = process.env.NEXT_PUBLIC_BAUBL_BACKEND === "aws";
let configuration: Promise<void> | undefined;

export function configureAws(): Promise<void> {
  if (!awsMode) return Promise.resolve();
  if (typeof window === "undefined") return Promise.reject(new Error("AWS client requires a browser."));
  configuration ??= (async () => {
    const response = await fetch("/amplify_outputs.json", { cache: "no-store" });
    if (!response.ok) throw new Error("AWS configuration not found. Ask the deployment owner to generate amplify_outputs.json.");
    const outputs = await response.json();
    if (!outputs.auth || !outputs.data || !outputs.storage) throw new Error("Incomplete AWS configuration.");
    Amplify.configure(outputs as ResourcesConfig);
  })().catch((err) => { configuration = undefined; throw err; });
  return configuration;
}
