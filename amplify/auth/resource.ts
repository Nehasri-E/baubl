import { defineAuth } from "@aws-amplify/backend";

/** Email sign-in. Self-service signups are customers; administrators grant VENDOR group membership. */
export const auth = defineAuth({
  loginWith: { email: true },
  groups: ["CUSTOMER", "VENDOR"],
  userAttributes: {
    preferredUsername: { mutable: true, required: false },
  },
});
