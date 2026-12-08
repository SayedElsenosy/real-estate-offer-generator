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
 const origin="https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(id)+"?alt=media";
 let url=origin;
 for(let hop=0;hop<4;hop++){
  const response=await fetch(url,{headers:url===origin?{Authorization:"Bearer "+token}:{},cache:"no-store",signal:AbortSignal.timeout(12000),redirect:"manual"});
  if(response.status>=300&&response.status<400){
   const location=response.headers.get("location");
   if(!location)throw Error("Original offer brochure unavailable");
   const next=new URL(location,url);
   if(next.protocol!=="https:"||next.username||next.password||!["google.com","googleapis.com","googleusercontent.com"].some(h=>next.hostname===h||next.hostname.endsWith("."+h)))throw Error("Original offer brochure unavailable");
   url=next.href;
   continue;
  }
  if(!response.ok||Number(response.headers.get("content-length")||0)>limit)throw Error("Original offer brochure unavailable");
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.length<100||bytes.length>limit||String.fromCharCode(...bytes.subarray(0,5))!=="%PDF-"||hex(await crypto.subtle.digest("SHA-256",bytes))!==asset.sha256)
   throw Error("Original offer brochure did not pass integrity checks");
  let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
 }
 throw Error("Original offer brochure unavailable");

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
