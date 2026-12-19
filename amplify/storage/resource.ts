import { defineStorage } from "@aws-amplify/backend";

/** Vendor portfolio photos. Public read, vendors write to their own folder. */
export const storage = defineStorage({
  name: "baublPortfolio",
  access: (allow) => ({
    "portfolio/{entity_id}/*": [
      allow.guest.to(["read"]),
      allow.authenticated.to(["read"]),
      allow.entity("identity").to(["read", "write", "delete"]),
    ],
  }),
});
