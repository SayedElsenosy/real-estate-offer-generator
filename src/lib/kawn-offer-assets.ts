import {getGoogleAccessToken} from "@/lib/sheets";
export type KawnOfferArtwork={intro:string;clinic?:string;end:string};
const ids={intro:"1IuViHYf0GTWD0NYqq7aKlJqiK9wd-G91",clinic:"10mSLpEA7sCdVY3KxSEfaq9aodNgqnb33",end:"1BdHAeUL4EDFXXv1BaiKQsZ3zG_tFTHCj"} as const;
export function isKawnClinic(unit:{code:string;type?:string}){return /clinic|عياد/i.test(unit.type||"")||/(?:^|[- /])CL(?:[- /]|$)/i.test(unit.code);}
async function part(token:string,key:keyof typeof ids){
 const r=await fetch("https://www.googleapis.com/drive/v3/files/"+ids[key]+"?alt=media",{headers:{Authorization:"Bearer "+token},cache:"no-store",signal:AbortSignal.timeout(12000)});
 if(!r.ok||Number(r.headers.get("content-length")||0)>2500000)throw Error("Kawn original offer artwork unavailable: "+key);
 const bytes=new Uint8Array(await r.arrayBuffer());
 if(bytes.length>2500000||bytes.length<100||String.fromCharCode(...bytes.subarray(0,5))!=="%PDF-")throw Error("Invalid Kawn original offer artwork");
 let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);
}
export async function getKawnOfferArtwork(userId:string,unit:{code:string;type?:string}):Promise<KawnOfferArtwork>{
 const token=await getGoogleAccessToken(userId);
 const [intro,end,clinic]=await Promise.all([part(token,"intro"),part(token,"end"),isKawnClinic(unit)?part(token,"clinic"):Promise.resolve(undefined)]);
 return {intro,end,clinic};
}
