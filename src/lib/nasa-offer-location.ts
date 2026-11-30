import { getNasaFloor, nasaFloorKey } from "@/lib/nasa-floor-source";
import { dynamicUnitShapes,partitionKey } from "@/lib/dynamic-unit-geometry";
import { unitKey } from "@/lib/unit-code";
export type NasaOfferLocation={
  image:string;
  outline:string;
  unitCode:string;
  review:boolean;
};
export async function getNasaOfferLocation(userId:string,code:string,floor:string,inventory:{code:string;floor:string}[]=[{code,floor}]):Promise<NasaOfferLocation|null>{
  const key=nasaFloorKey(floor);
  if(key===null)return null;
  const data=await getNasaFloor(userId,key);
  const rows=inventory.filter(u=>nasaFloorKey(u.floor)===key);
  const shapes=dynamicUnitShapes(data.units,rows).filter(shape=>partitionKey(shape.code)===partitionKey(code));
  if(shapes.length!==1)return null;
  return {image:data.image,outline:shapes[0].d,unitCode:shapes[0].code,review:shapes[0].review||!!shapes[0].dynamicPartition};
}
