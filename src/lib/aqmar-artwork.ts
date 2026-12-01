import {getGoogleAccessToken} from "@/lib/sheets";
import {aqmarArtworkIds} from "@/lib/aqmar-artwork-assets";
const MAX_BYTES=500_000;
export async function readAqmarArtwork(userId:string,key:string):Promise<Uint8Array>{
 if(!Object.hasOwn(aqmarArtworkIds,key))throw Error("Unmapped AQMAR artwork");
 const id=aqmarArtworkIds[key],token=await getGoogleAccessToken(userId);
 const original="https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"?alt=media";
 let url=original;
 for(let i=0;i<4;i++){
  const r=await fetch(url,{redirect:"manual",cache:"no-store",headers:url===original?{Authorization:"Bearer "+token}:{},signal:AbortSignal.timeout(9000)});
  if(r.status>=300&&r.status<400){
   const next=new URL(r.headers.get("location")||"",url);
   if(next.protocol!=="https:"||!["google.com","googleapis.com","googleusercontent.com"].some(h=>next.hostname===h||next.hostname.endsWith("."+h)))throw Error("Untrusted artwork redirect");
   url=next.href;continue;
  }
  if(!r.ok||Number(r.headers.get("content-length")||0)>MAX_BYTES)throw Error("AQMAR artwork unavailable");
  const b=new Uint8Array(await r.arrayBuffer());
  if(b.length<200||b.length>MAX_BYTES||b[0]!==255||b[1]!==216)throw Error("Unsupported artwork");
  return b;
 }
 throw Error("Too many artwork redirects");
}
export async function aqmarArtworkData(userId:string,key:string){
 const b=await readAqmarArtwork(userId,key);let raw="";
 for(let i=0;i<b.length;i+=8192)raw+=String.fromCharCode(...b.subarray(i,i+8192));
 return "data:image/jpeg;base64,"+btoa(raw);
}
