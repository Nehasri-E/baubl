export function addressError(value = "") {
  const address = value.trim();
  if (!address) return "Enter a delivery address.";
  if (address.length > 1000 || address.length < 8 || !/\p{L}/u.test(address) ||
      address.split(/[\s,]+/).filter(part => /[\p{L}\p{N}]/u.test(part)).length < 2) {
    return "Include the building or street and your area or city.";
  }
  return "";
}

export function vendorError(label: string, value: string) {
  if (label === "Business name" && !value.trim()) return "Enter a business name.";
  if (label === "Contact email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid contact email.";
  if (label === "Phone" && value && (!/^\+?[\d ()-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g, "")))) return "Enter a phone number with 7 to 15 digits.";
  if (label === "Making charge (₹)" || label === "Turnaround (days)") {
    const min = label === "Making charge (₹)" ? 0 : 1;
    if (!value || !Number.isSafeInteger(Number(value)) || Number(value) < min || Number(value) > 100000000)
      return "Enter a whole number from " + min + " to 100000000.";
  }
  return "";
}
