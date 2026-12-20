import { configureAws } from "./aws-config";
import { getCurrentUser, fetchAuthSession, fetchUserAttributes } from "aws-amplify/auth";
import type { User } from "./types";

export async function getAwsUser(): Promise<User | null> {
  await configureAws();
  let current;
  try { current = await getCurrentUser(); }
  catch (error) {
    if (error instanceof Error && error.name === "UserUnAuthenticatedException") return null;
    throw error;
  }
  const [attributes, session] = await Promise.all([fetchUserAttributes(), fetchAuthSession()]);
  const groups = session.tokens?.idToken?.payload["cognito:groups"];
  return {
    id: current.userId,
    email: attributes.email ?? "",
    name: attributes.preferred_username || attributes.email || current.username,
    role: Array.isArray(groups) && groups.includes("VENDOR") ? "VENDOR" : "CUSTOMER",
  };
}
