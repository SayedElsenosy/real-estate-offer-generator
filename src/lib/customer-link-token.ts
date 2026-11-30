import {EncryptJWT,jwtDecrypt} from "jose";
import {z} from "zod";
export const LINK_DAYS=7;
export const linkInput=z.object({projectId:z.string().min(1).max(80),unitCode:z.string().min(1).max(120),unitFloor:z.string().min(1).max(80),planIds:z.array(z.string().min(1).max(120)).min(1).max(5).refine(x=>new Set(x).size===x.length),language:z.enum(["ar","en"]).default("ar"),contact:z.string().regex(/^\+?[1-9]\d{7,14}$/).or(z.literal("")).default("")}).strict();
export type LinkInput=z.infer<typeof linkInput>;
const audience="atelier-customer-unit-v1";
const payloadSchema=linkInput.extend({owner:z.string().min(1).max(200),exp:z.number(),iat:z.number(),aud:z.literal(audience)}).strict();
async function key(secret:string){
 if(secret.length<40)throw Error("Customer links are unavailable");
 return new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(audience+"\0"+secret)));
}
export async function createCustomerToken(input:LinkInput,owner:string,secret:string){
 return new EncryptJWT({...linkInput.parse(input),owner}).setProtectedHeader({alg:"dir",enc:"A256GCM"}).setAudience(audience).setIssuedAt().setExpirationTime(LINK_DAYS+"d").encrypt(await key(secret));
}
export async function verifyCustomerToken(token:string,secret:string){
 if(token.length>4096)return null;
 try{const {payload}=await jwtDecrypt(token,await key(secret),{audience,keyManagementAlgorithms:["dir"],contentEncryptionAlgorithms:["A256GCM"],maxTokenAge:LINK_DAYS+"d"});return payloadSchema.parse(payload);}catch{return null;}
}
