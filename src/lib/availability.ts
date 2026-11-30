export function isAvailable(status: string): boolean {
  const normalized = String(status).normalize("NFKC").trim().toLowerCase().replace(/\s+/g, "");
  return ["available", "avail", "for sale", "forsale", "متاح", "متاحة", "متوفر", "متوفرة"].includes(normalized);
}
