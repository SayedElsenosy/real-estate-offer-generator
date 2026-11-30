import {getGoogleAccessToken} from "@/lib/sheets";
import {KAWN_FLOORS,KAWN_SOURCE_HASH,type KawnFloorKey,type KawnFloorData} from "@/lib/kawn-plan-types";
const resolved=new Map<KawnFloorKey,{data:KawnFloorData;expiry:number}>();
export async function getKawnFloor(userId:string,floor:KawnFloorKey):Promise<KawnFloorData>{
 const cached=resolved.get(floor);if(cached&&cached.expiry>Date.now())return cached.data;
 const config=KAWN_FLOORS[floor],token=await getGoogleAccessToken(userId);
 const response=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(config.driveId)+"?alt=media",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
 if(!response.ok)throw Error("Kawn floor source unavailable (HTTP "+response.status+")");
 const body=await response.text();if(body.length>1_000_000)throw Error("Kawn source too large");
 const data=JSON.parse(body) as KawnFloorData;
 if(data.floor!==floor||data.sourceHash!==KAWN_SOURCE_HASH||data.sourceType!=="autocad-sales-reference"||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data.image)||!Array.isArray(data.units)||data.units.length!==config.count)throw Error("Kawn source failed integrity check");
 const vb=data.viewBox.split(/\s+/).map(Number);if(vb.length!==4||vb.some(v=>!Number.isFinite(v))||vb[2]<=0||vb[3]<=0)throw Error("Invalid Kawn view box");
 const seen=new Set<string>();
 for(const s of data.units){const key=s.code.toUpperCase();if(seen.has(key)||!/^M[-\d.,L\s]+Z$/.test(s.d)||!["source-label","typical-floor-inference"].includes(s.method))throw Error("Invalid Kawn unit shape");seen.add(key);}
 const review=data.unassigned||[];
 if(!Array.isArray(review)||review.length!==config.reviewCount)throw Error("Invalid Kawn reference area count");
 for(const s of review){if(!new RegExp("^KAWN-F"+floor+"-REF-[0-9]{3}$").test(s.id)||seen.has(s.id)||!/^M[-\d.,L\s]+Z$/.test(s.d))throw Error("Invalid Kawn reference area");seen.add(s.id);}
 resolved.set(floor,{data,expiry:Date.now()+30*60_000});return data;
}
