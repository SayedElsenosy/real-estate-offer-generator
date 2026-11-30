import type {InventoryUnit} from "@/lib/sheets";
export type VidaOfferDetails={outdoorArea:string|null;rooms:string|null};
export function vidaOfferDetails(unit:InventoryUnit):VidaOfferDetails{
 const h=unit.sourceHeaders||[],cells=unit.sourceCells||[];
 const key=(v:string)=>v.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g,"");
 function field(name:string){const indexes=h.flatMap((v,i)=>key(v)===key(name)?[i]:[]);return indexes.length===1?String(cells[indexes[0]]||"").trim():null;}
 const raw=field("Garden/Outdoor"),n=raw?.replace(/[,\s]/g,"")||"";
 const outdoorArea=/^\d+(?:\.\d+)?$/.test(n)&&Number.isFinite(Number(n))?n:null;
 return {outdoorArea,rooms:field("Rooms")||null};
}
