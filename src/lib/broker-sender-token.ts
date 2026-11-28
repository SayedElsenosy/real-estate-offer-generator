// Dedicated local sender credential, scoped only to the existing broker
// plans/inventory/offer routes and bounded marketing draft endpoint. Never grants admin login.
export async function verifySenderToken(token:string,configured=process.env.BROKER_SENDER_TOKEN){
 if(!configured||configured.length<32||configured.length>512||typeof token!=="string"||token.length<32||token.length>512)return false;
 const digest=async(value:string)=>new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)));
 const [a,b]=await Promise.all([digest(token),digest(configured)]);let diff=0;
 for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
