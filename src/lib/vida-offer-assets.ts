import {getGoogleAccessToken} from "@/lib/sheets";
export type VidaOfferArtwork={intro:string;end:string};
const ids={intro:"1Ru2Jd3Y9ryAJdVhyzOf-O1lEAtNQTNuY",end:"1zrsnjYz-FUlUz5MS-bVzayU1-fdJT3ne"} as const;
async function part(token:string,key:keyof typeof ids){
 const r=await fetch("https://www.googleapis.com/drive/v3/files/"+ids[key]+"?alt=media",{headers:{Authorization:"Bearer "+token},cache:"no-store",signal:AbortSignal.timeout(15000)});
 if(!r.ok||Number(r.headers.get("content-length")||0)>2500000)throw Error("Vida original offer artwork unavailable: "+key);
 const bytes=new Uint8Array(await r.arrayBuffer());
 if(bytes.length>2500000||bytes.length<100||String.fromCharCode(...bytes.subarray(0,5))!=="%PDF-")throw Error("Invalid Vida original offer artwork");
 let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);
}
export async function getVidaOfferArtwork(userId:string):Promise<VidaOfferArtwork>{
 const token=await getGoogleAccessToken(userId);
 const [intro,end]=await Promise.all([part(token,"intro"),part(token,"end")]);return {intro,end};
}
