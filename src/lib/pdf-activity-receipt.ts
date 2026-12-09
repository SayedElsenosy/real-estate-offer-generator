import { SignJWT, jwtVerify } from "jose";

const audience = "atelier:rendered-pdf";
const issuer = "offer-atelier";
function key() {
 const secret=process.env.ATELIER_ACCOUNT_SECRET || process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
 return secret ? new TextEncoder().encode(secret) : null;
}
// Only an authenticated, successfully verified quote response can mint this.
export async function pdfActivityReceipt(accountId:string) {
 try{
  const secret=key();if(!secret)return null;
  return await new SignJWT({}).setProtectedHeader({alg:"HS256",typ:"JWT"})
    .setIssuer(issuer).setAudience(audience).setSubject(accountId)
    .setIssuedAt().setExpirationTime("10m").sign(secret);
 }catch{return null;} // Reporting must never interrupt offer generation.
}
export async function pdfActivityTime(receipt:string,accountId:string) {
 try{
  const secret=key();if(!secret)return null;
  const {payload}=await jwtVerify(receipt,secret,{algorithms:["HS256"],issuer,audience,subject:accountId,
    maxTokenAge:"10m",requiredClaims:["iat","exp"]});
  return typeof payload.iat==="number" ? new Date(payload.iat*1000).toISOString():null;
 }catch{return null;}
}
