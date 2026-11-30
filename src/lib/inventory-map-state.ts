/** Shared inventory status mapping for every interactive plan.
 * Unknown or blocked states remain unavailable, never available by inference.
 */
export type InventoryMapState = "available" | "reserved" | "closed";
export function inventoryMapState(status:string):InventoryMapState {
  const key=String(status||"").normalize("NFKC").trim().toLowerCase().replace(/[\s_\-]+/g,"");
  if(["available","avail","forsale","متاح","متاحة","متوفر","متوفرة"].includes(key))return "available";
  if(["reservation","reserved","booked","booking","محجوز","محجوزة","حجز","تمالحجز","قيدالحجز","تحتالحجز"].includes(key))return "reserved";
  return "closed";
}
