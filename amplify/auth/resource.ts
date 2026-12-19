import { defineAuth } from "@aws-amplify/backend";

/** Email sign-in. Users pick a role at sign-up; the role is stored as a Cognito group. */
export const auth = defineAuth({
  loginWith: { email: true },
  groups: ["CUSTOMER", "VENDOR"],
  userAttributes: {
    preferredUsername: { mutable: true, required: false },
  },
});
