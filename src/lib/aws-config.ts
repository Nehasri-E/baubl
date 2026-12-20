/**
 * Baubl always runs against the real AWS backend (Cognito sign-in, AppSync + DynamoDB data, S3 photos).
 * There is no demo mode: a missing or broken config is an error, never a silent fallback.
 */
import { Amplify, type ResourcesConfig } from "aws-amplify";

export const awsMode = true as const;
let configuration: Promise<void> | undefined;

export function configureAws(): Promise<void> {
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
