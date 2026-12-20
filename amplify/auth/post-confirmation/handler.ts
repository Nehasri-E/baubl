import type { PostConfirmationTriggerHandler } from "aws-lambda";
import {
  AdminAddUserToGroupCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";

const client = new CognitoIdentityProviderClient();

/**
 * The sign-up form sends `custom:role` ("CUSTOMER" or "VENDOR"). The attribute is immutable, so it
 * can't be changed after sign-up. Anything that isn't exactly "VENDOR" becomes a customer.
 */
export const handler: PostConfirmationTriggerHandler = async (event) => {
  // Only on first email confirmation, not on "forgot password" confirmations.
  if (event.triggerSource !== "PostConfirmation_ConfirmSignUp") return event;

  const group = event.request.userAttributes["custom:role"] === "VENDOR" ? "VENDOR" : "CUSTOMER";
  await client.send(
    new AdminAddUserToGroupCommand({
      GroupName: group,
      UserPoolId: event.userPoolId,
      Username: event.userName,
    }),
  );
  return event;
};
