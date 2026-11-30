import {getKawnFloor} from "@/lib/kawn-floor-source";
import {kawnFloorKey} from "@/lib/kawn-plan-types";
import {dynamicUnitShapes,partitionKey} from "@/lib/dynamic-unit-geometry";
export type KawnOfferLocation={image:string;viewBox:string;outline:string|null;review:boolean};
export async function getKawnOfferLocation(userId:string,code:string,floor:string,inventory:{code:string;floor:string}[]):Promise<KawnOfferLocation|null>{
 const key=kawnFloorKey(floor);if(key===null)return null;
 try{const model=await getKawnFloor(userId,key);
 const rows=inventory.filter(u=>kawnFloorKey(u.floor)===key);
 const shapes=dynamicUnitShapes(model.units,rows).filter(s=>partitionKey(s.code)===partitionKey(code));
 // Inferred typical-floor locations remain visible for review in the UI,
 // but never highlight an unverified commercial code in a client PDF.
 const outline=shapes.length===1&&shapes[0].method==="source-label"?shapes[0].d:null;
 return {image:model.image,viewBox:model.viewBox,outline,review:true};
 }catch{return null;}
}
