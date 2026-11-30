import {SignJWT,importJWK,type JWK} from "jose";
const enc=new TextEncoder();
export const b64=(data:Uint8Array)=>btoa(String.fromCharCode(...data)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
export const unb64=(s:string)=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),x=>x.charCodeAt(0));
export const join=(...parts:Uint8Array[])=>{const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let i=0;for(const p of parts){out.set(p,i);i+=p.length;}return out;};
export function approvedPushEndpoint(value:string){
 try{const u=new URL(value);const h=u.hostname;return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash&&value.length<=2048&&(h==="fcm.googleapis.com"||h==="updates.push.services.mozilla.com"||h.endsWith(".push.services.mozilla.com")||h==="web.push.apple.com"||h.endsWith(".push.apple.com")||h.endsWith(".notify.windows.com"));}catch{return false;}
}
async function hkdf(ikm:Uint8Array<ArrayBuffer>,salt:Uint8Array<ArrayBuffer>,info:Uint8Array<ArrayBuffer>,length:number){
 const key=await crypto.subtle.importKey("raw",ikm,"HKDF",false,["deriveBits"]);
 return new Uint8Array(await crypto.subtle.deriveBits({name:"HKDF",hash:"SHA-256",salt,info},key,length));
}
export async function encryptPush(message:string,publicKey:string,auth:string){
 const ua=unb64(publicKey),authSecret=unb64(auth);if(ua.length!==65||ua[0]!==4||authSecret.length!==16)throw Error("Invalid push keys");
 const client=await crypto.subtle.importKey("raw",ua,{name:"ECDH",namedCurve:"P-256"},false,[]);
 const ephemeral=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
 const as=new Uint8Array(await crypto.subtle.exportKey("raw",ephemeral.publicKey));
 const shared=new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH",public:client},ephemeral.privateKey,256));
 const ikm=await hkdf(shared,authSecret,join(enc.encode("WebPush: info\0"),ua,as),256);
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const cek=await hkdf(ikm,salt,enc.encode("Content-Encoding: aes128gcm\0"),128);
 const nonce=await hkdf(ikm,salt,enc.encode("Content-Encoding: nonce\0"),96);
 const plaintext=join(enc.encode(message),new Uint8Array([2]));if(plaintext.length>3500)throw Error("Push payload too large");
 const key=await crypto.subtle.importKey("raw",cek,{name:"AES-GCM"},false,["encrypt"]);
 const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce,tagLength:128},key,plaintext));
 const record=new Uint8Array(5);new DataView(record.buffer).setUint32(0,4096);record[4]=as.length;
 return join(salt,record,as,ciphertext);
}
export function vapidPublic(jwk:JWK){if(jwk.kty!=="EC"||jwk.crv!=="P-256"||!jwk.x||!jwk.y)throw Error("Invalid VAPID key");return b64(join(new Uint8Array([4]),unb64(jwk.x),unb64(jwk.y)));}
export function vapidConfig(){const raw=process.env.ATELIER_VAPID_JWK;if(!raw)throw Error("Push not configured");return JSON.parse(raw) as JWK;}
export async function sendPush(endpoint:string,p256dh:string,auth:string,message:string){
 if(!approvedPushEndpoint(endpoint))throw Error("Unsupported push endpoint");
 const jwk=vapidConfig(),publicKey=vapidPublic(jwk),key=await importJWK(jwk,"ES256");
 const jwt=await new SignJWT({sub:"https://real-estate-offer-generator.sayedelsenosy65.workers.dev"}).setProtectedHeader({alg:"ES256",typ:"JWT"}).setAudience(new URL(endpoint).origin).setIssuedAt().setExpirationTime("12h").sign(key);
 const body=await encryptPush(message,p256dh,auth);
 const r=await fetch(endpoint,{method:"POST",redirect:"error",headers:{"Authorization":"vapid t="+jwt+", k="+publicKey,"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream","TTL":"3600","Urgency":"normal"},body,signal:AbortSignal.timeout(10000)});
 return r.status;
}
