import type { CustomerContact } from "./types";
import { addressError, vendorError } from "./validation";

export function checkContact(input: CustomerContact): CustomerContact {
  const email = input.email.trim();
  const phone = input.phone.trim();
  const address = input.address?.trim() || "";
  if (email.length > 254 || vendorError("Contact email", email))
    throw new Error("Enter a valid email address.");
  const digits = phone.replace(/\D/g, "");
  if (phone.length > 32 || vendorError("Phone", phone) ||
      !(phone.startsWith("+") ? digits.length >= 8 : digits.length === 10))
    throw new Error("Enter a 10-digit number or include the country code starting with +.");
  if (address && addressError(address)) throw new Error(addressError(address));
  return { email, phone, address };
}

// Older demo profiles used an email as their display name.
export function publicName(name: string) {
  return !name.trim() || name.includes("@") || /^\+?[\d ()-]{7,}$/.test(name.trim())
    ? "Baubl designer" : name.trim();
}
