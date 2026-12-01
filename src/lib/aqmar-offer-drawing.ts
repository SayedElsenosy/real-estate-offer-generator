import {aqmarUnitReference} from "@/lib/aqmar-unit-reference";
import {aqmarArtworkData} from "@/lib/aqmar-artwork";
import {parseAqmarCode,aqmarFloorReference} from "@/lib/aqmar-site-map";
import type {InventoryUnit} from "@/lib/sheets";
export type AqmarPdfDrawing={building:number|"H";wing:string;planImage:string|null;masterImage:string|null;floorImage:string|null;page:number|null;status:"matched"|"needs-review"};
export async function getAqmarPdfDrawing(userId:string,unit:InventoryUnit):Promise<AqmarPdfDrawing|null>{
 const p=parseAqmarCode(unit.code);if(!p)return null;
 const ref=aqmarUnitReference(unit),floor=aqmarFloorReference(p.building,p.floor);
 const safe=(key:string)=>aqmarArtworkData(userId,key).catch(()=>null);
 const [masterImage,planImage,floorImage]=await Promise.all([safe("site"),ref?safe(ref.asset):Promise.resolve(null),floor?safe("floor-"+floor):Promise.resolve(null)]);
 return {building:p.building,wing:p.wing,masterImage,planImage,floorImage,page:ref?.page??null,status:ref&&planImage?"matched":"needs-review"};
}
