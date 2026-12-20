import { defineFunction } from "@aws-amplify/backend";

/** Runs right after a user confirms their email. Puts them in the CUSTOMER or VENDOR group. */
export const postConfirmation = defineFunction({
  name: "post-confirmation",
  // Keeps the function in the auth stack so auth <-> function don't form a circular dependency.
  resourceGroupName: "auth",
});
