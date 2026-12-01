import {readPublicProject,readOfferPlans} from "@/lib/public-data";
import {getRecentInventory} from "@/lib/inventory-cache";
import {unitKey} from "@/lib/unit-code";
import {isAvailable} from "@/lib/availability";
import {isUnitPlanEligible} from "@/lib/unit-plan-eligibility";
import {brokerSchedule} from "@/lib/broker-calculation";
import {calculateVidaWorkbookSchedule,isVidaWorkbookPlanId} from "@/lib/vida-payments";
import {getCairoOfferLocation} from "@/lib/cairo-offer-location";
import {getKawnOfferLocation} from "@/lib/kawn-offer-location";
import {getNasaOfferLocation} from "@/lib/nasa-offer-location";
import {getVidaPdfDrawing} from "@/lib/vida-brochure-download";
import {brandFor} from "@/lib/project-branding";
import {readMarketingLibrary} from "@/lib/marketing-library-store";
import {getGoogleAccessToken} from "@/lib/sheets";
import type {LinkInput} from "@/lib/customer-link-token";
export const secret=()=>process.env.CUSTOMER_LINK_SECRET||process.env.SHARED_ACCESS_TOKEN||"";
export async function customerUnit(input:LinkInput,owner:string){
 const project=await readPublicProject(input.projectId);
 if(!project?.spreadsheetId)throw Error("Inventory unavailable");
 const {units,lastReadAt}=await getRecentInventory(owner,project.spreadsheetId,project.sheetRange,project.name);
 const matching=units.filter(u=>unitKey(u.code)===unitKey(input.unitCode)&&u.floor===input.unitFloor);
 const unit=matching.length===1?matching[0]:null;
 const available=!!unit&&isAvailable(unit.status);
 const date=new Date();
 const plans=available?await readOfferPlans(input.projectId,input.planIds):[];
 const options=unit?plans.filter(p=>isUnitPlanEligible(project.id,unit,p)).flatMap(p=>{try{return [{id:p.id,name:p.name,schedule:project.id==="vida"&&isVidaWorkbookPlanId(p.id)?calculateVidaWorkbookSchedule(unit.price,p.id,date):brokerSchedule(unit,p,date)}];}catch{return [];}}):[];
 return {project,unit,units,available,options,lastReadAt};
}
export async function customerDetails(input:LinkInput,owner:string){
 const d=await customerUnit(input,owner),b=brandFor(input.projectId);
 const {project,unit,available,options,lastReadAt}=d;
 const assets=await readMarketingLibrary(project.id).catch(()=>[]);
 // Drive file IDs remain stable when the marketing catalog regenerates asset keys.
 const brochureIds:Record<string,string[]>={
  "cairo-plaza": [
    "1ifXkGeFOQkxZE53roybQSKwr7NYLOkX0"
  ],
  "kawn": [
    "1IuViHYf0GTWD0NYqq7aKlJqiK9wd-G91",
    "10mSLpEA7sCdVY3KxSEfaq9aodNgqnb33",
    "1kXAiNnEMcuGMniPaIKPkphCe14V5Dmpl"
  ],
  "nasa": [
    "1sqW5jONWh94Ww9KK7ktXujWNPXHGmE6Z"
  ],
  "vida": [
    "1Ru2Jd3Y9ryAJdVhyzOf-O1lEAtNQTNuY",
    "1RXDrlnuomdCXzM8EkeYx2FDUE7CdCd_H",
    "1hqf7bSgYHtimTZTGTihgqAlIRUT_hZUT",
    "1eADOs7YJCIqw3j9T7VcznADU7g2r37jY"
  ],
  "aqmar": [
    "1Z6LmgsEX3zZcwJjdzp1oCdr7YNAmkScf",
    "18nUEL9FZC19dU0tPmEJ0cKoRwlQwmqEj"
  ]
};
 const brochures=(brochureIds[project.id]||[]).flatMap(id=>{
  const a=assets.find(a=>a.driveId===id&&a.projectId===project.id&&!a.hidden&&a.kind==="pdf");
  return a?[{ar:a.ar,en:a.en,url:"https://drive.google.com/file/d/"+encodeURIComponent(a.driveId)+"/view"}]:[];
 });
 // Curated customer-facing links only. Never proxy private files or change Drive ACLs.
 const mediaIds:Record<string,{image:string[];video:string[]}>={"cairo-plaza":{"image":["1Vk1OEGSeToN5FjjbT0vl8DipGPs3EEEn","1bnPBvyj0z-UoxVX1EoSUBvj2rYnMH8lF","1dhnOpJm6dUBsIkytfAEkq9p0dPKr7fbL","1P4wCjdNPv7h-Y8lS3ZjFNQ18RTtUtfoE"],"video":["1xaZ9r6TsRuoQ0xe7Y_j6CwZY1-kE3Cz7","14jMazsgmEfyGI5GjBryAdBml8cDh58FI"]},"kawn":{"image":["1SrfVrXmaFrSFVcZ_e5eHjYhQlA2mWVsk","1hNjbn4s5xjKamA2zNZuBqtA0nMlMLgAM","19zRZE-d4Flo_iBdw1BaWQLij70gtBQYW","1Zv0bBwK50P362wAj1ygMZIuFLwI3_d8r"],"video":[]},"nasa":{"image":[],"video":[]},"vida":{"image":["1fkhypTeyWYax73mI-DtqxQky_ecoURNv","1fUOQXa0It5Y0Fo9Fi8l77WZotcUfDPNM","1TKZr_1ClH17xvffbVCQNb87-_pTRGYyu","1s1I-clECvbT4CjOc3BdGvtf-ESI7cSmd"],"video":["1YzmPq-u9hFh1pSAG2aLuhQysdBo60boY"]},"aqmar":{"image":["1NKGLkh7oqaaUGws7KeOsYoqLpUlEdVdA","1APo3-4b5paXx2ZqK4OggkBpiNGBObkoM","15KNWS_Dy5qle7vsCwZ2bDZJc6zonF8kH","1bOzgOvJRbsJYcpICMXyf5kUv5DWRSRzF"],"video":["1M_b38GqlPirIcyzoIJrg0DlzRl6LDu_H"]}};
 const selected=mediaIds[project.id];
 const media=selected?(["image","video"] as const).flatMap(kind=>selected[kind].flatMap((id,index)=>{
  const a=assets.find(a=>a.projectId===project.id&&a.driveId===id&&a.kind===kind&&!a.hidden);
  return a?[{id,kind,ar:(kind==="image"?"صورة المشروع ":"فيديو المشروع ")+(index+1),en:(kind==="image"?"Project image ":"Project video ")+(index+1),url:"https://drive.google.com/file/d/"+encodeURIComponent(id)+"/view"}]:[];
 })):[];
 return {projectId:project.id,project:project.name,company:project.companyName,brand:{ar:b.ar,en:b.en,accent:b.accent,logo:b.logo,cover:b.cover,darkLogo:b.darkLogo},unit:unit?{code:unit.code,floor:unit.floor,area:unit.area,type:unit.type||"",price:available?unit.price:null}:null,available,options,lastReadAt,language:input.language,contact:input.contact,brochures,media};
}
export async function customerDrawing(input:LinkInput,owner:string){
 const {project,unit,units}=await customerUnit(input,owner);if(!unit)return null;
 if(project.id==="cairo-plaza"){
 const d=await getCairoOfferLocation(unit.code,unit.floor,units);return d?{kind:"svg" as const,viewBox:"0 0 214 155",paths:d.cadPaths.map(x=>({d:x.d})),outline:d.unitPaths.filter(x=>x.code===d.selectedCode).map(x=>x.d),review:d.reviewed}:null;
 }
 if(project.id==="kawn"){const d=await getKawnOfferLocation(owner,unit.code,unit.floor,units);return d?{kind:"image" as const,image:d.image,viewBox:d.viewBox,outline:d.outline?[d.outline]:[],review:true}:null;}
 if(project.id==="nasa"){const d=await getNasaOfferLocation(owner,unit.code,unit.floor,units);return d?{kind:"image" as const,image:d.image,viewBox:"0 0 792 612",outline:[d.outline],review:true}:null;}
 if(project.id==="vida"){const d=await getVidaPdfDrawing(owner,unit);return d?.planImage?{kind:"brochure" as const,image:d.planImage,review:false}:null;}
 const p=await readPublicProject(project.id,unit.floor);
 const f=p?.floorPlans.find(f=>f.floor===unit.floor&&f.reviewStatus==="APPROVED");
 if(!f)return null;
 const shapes=f.shapes as {unitCode:string;d:string}[];
 const outline=shapes.filter(s=>unitKey(s.unitCode)===unitKey(unit.code)).map(s=>s.d);
 return outline.length===1?{kind:"svg" as const,viewBox:f.viewBox,paths:shapes.map(s=>({d:s.d})),outline,review:false}:null;
}
export async function customerArtwork(input:LinkInput,owner:string,kind:"logo"|"cover"){
 const b=brandFor(input.projectId)[kind];if(!b)return null;
 const asset=(await readMarketingLibrary(input.projectId)).find(a=>a.key===b.key&&!a.hidden&&a.kind==="image");
 if(!asset)return null;
 const token=await getGoogleAccessToken(owner);
 const original="https://www.googleapis.com/drive/v3/files/"+encodeURIComponent(asset.driveId)+"?alt=media";
 let url=original;
 for(let i=0;i<4;i++){
 const r=await fetch(url,{redirect:"manual",cache:"no-store",headers:url===original?{Authorization:"Bearer "+token}:{},signal:AbortSignal.timeout(12000)});
 if(r.status>=300&&r.status<400){const next=new URL(r.headers.get("location")||"",url);if(next.protocol!=="https:"||!["google.com","googleapis.com","googleusercontent.com"].some(h=>next.hostname===h||next.hostname.endsWith("."+h)))return null;url=next.href;continue;}
 if(!r.ok||Number(r.headers.get("content-length")||0)>3000000)return null;
 const data=new Uint8Array(await r.arrayBuffer());
 const png=[137,80,78,71,13,10,26,10].every((v,i)=>data[i]===v),jpeg=data[0]===255&&data[1]===216;
 if(data.length>3000000||(!png&&!jpeg))return null;
 return {data,mime:png?"image/png":"image/jpeg"};
 }
 return null;
}
