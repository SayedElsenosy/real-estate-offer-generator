import {getGoogleAccessToken} from "@/lib/sheets";
import type {BrochureArtwork} from "@/lib/brochure-branded-pdf";
type Project=BrochureArtwork["project"];
type Asset={pages:number;sha256:string};
type AssetIds=Record<Project,{intro:string;end:string}>;
// Owner-only Drive copies of intentionally curated source pages. Never put the PDFs in public assets.
const publishedAssets:Record<Project,{intro:Asset;end:Asset}>={
 nasa:{
  intro:{pages:4,sha256:"76e5b1369ba1137e1b1d3705ca85f0f1fdf844d092929d06012deb88ec43b369"},
  end:{pages:1,sha256:"2bb7fd8c7ffa62f1904a1a71a38f425894fb834a79399999e57ce4085be74760"}
 },
 aqmar:{
  intro:{pages:7,sha256:"09aabc97ab76c7c30c16243b54dbe1eb274fc1210e7f5428ede8d7832d15cef3"},
  end:{pages:1,sha256:"0cddc14ed235bde6ad87ae25f1c74dfa5d0a0a886e6703a87cd321e6434ad78a"}
 }
};
const limit=1_500_000;
const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
async function part(token:string,id:string,asset:Asset){
 const response=await fetch("https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"?alt=media",{
   headers:{Authorization:"Bearer "+token},cache:"no-store",signal:AbortSignal.timeout(12000),redirect:"error"
 });
 if(!response.ok||Number(response.headers.get("content-length")||0)>limit||!response.body)throw Error("Original offer brochure unavailable");
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let length=0;
 try{
  for(;;){
   const next=await reader.read();if(next.done)break;
   length+=next.value.length;if(length>limit){await reader.cancel();throw Error("Original offer brochure is too large");}chunks.push(next.value);
  }
 }finally{reader.releaseLock();}
 const bytes=new Uint8Array(length);let i=0;for(const chunk of chunks){bytes.set(chunk,i);i+=chunk.length;}
 if(length<100||String.fromCharCode(...bytes.subarray(0,5))!=="%PDF-"||hex(await crypto.subtle.digest("SHA-256",bytes))!==asset.sha256)
  throw Error("Original offer brochure did not pass integrity checks");
 let s="";for(i=0;i<length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(s);
}
export async function getBrochureOfferArtwork(userId:string,project:string):Promise<BrochureArtwork|null>{
 if(project!=="aqmar"&&project!=="nasa")return null;
 // Explicit deployment switch. Private Google file IDs are supplied as a Worker secret.
 const configured=process.env.BROCHURE_OFFER_DRIVE_IDS;
 if(!configured)return null;
 const ids=JSON.parse(configured) as Partial<AssetIds>;
 const ref=ids[project],assets=publishedAssets[project];
 if(!ref||![ref.intro,ref.end].every(id=>typeof id==="string"&&/^[A-Za-z0-9_-]{15,100}$/.test(id)))
  throw Error("Original offer brochure is not configured");
 const token=await getGoogleAccessToken(userId);
 const [intro,end]=await Promise.all([part(token,ref.intro,assets.intro),part(token,ref.end,assets.end)]);
 return {project,intro,end,introPages:assets.intro.pages,endPages:assets.end.pages};
}
