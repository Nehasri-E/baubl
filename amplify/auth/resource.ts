import { defineAuth } from "@aws-amplify/backend";
import { postConfirmation } from "./post-confirmation/resource";

/**
 * Email + password sign-in with email verification.
 * Anyone can sign up as a CUSTOMER or a VENDOR: the sign-up form sets the immutable `custom:role`
 * attribute and the post-confirmation trigger turns it into a Cognito group.
 */
export const auth = defineAuth({
  loginWith: { email: true },
  groups: ["CUSTOMER", "VENDOR"],
  userAttributes: {
    preferredUsername: { mutable: true, required: false },
    "custom:role": { dataType: "String", mutable: false, minLen: 1, maxLen: 16 },
  },
  triggers: { postConfirmation },
  access: (allow) => [allow.resource(postConfirmation).to(["addUserToGroup"])],
});
