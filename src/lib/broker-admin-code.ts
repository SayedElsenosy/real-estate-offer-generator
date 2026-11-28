import {SignJWT,jwtVerify} from "jose";
const issuer="offer-generator:broker-admin";
const audience="cairo-plaza-broker-automation:login";
const enc=new TextEncoder();
export const validChallenge=(v:unknown):v is string=>typeof v==="string"&&/^[A-Za-z0-9_-]{43}$/.test(v);
export async function brokerChallenge(verifier:string){const raw=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(verifier)));return btoa(String.fromCharCode(...raw)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");}
async function key(){const secret=process.env.AUTH_SECRET||process.env.NEXTAUTH_SECRET;if(!secret||secret.length<32)throw Error("Admin authorization unavailable");return new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode("broker-admin-code:v1:"+secret)));}
export async function issueBrokerCode(challenge:string,state:string){if(!validChallenge(challenge)||!validChallenge(state))throw Error("Invalid login request");return new SignJWT({challenge,state}).setProtectedHeader({alg:"HS256"}).setIssuer(issuer).setAudience(audience).setSubject("owner").setIssuedAt().setExpirationTime("2m").sign(await key());}
export async function checkBrokerCode(code:string,verifier:string,state:string){if(!validChallenge(verifier)||!validChallenge(state)||typeof code!=="string"||code.length>3000)return false;try{const {payload}=await jwtVerify(code,await key(),{issuer,audience,subject:"owner",algorithms:["HS256"],requiredClaims:["iat","exp"],maxTokenAge:"2m"});return payload.challenge===await brokerChallenge(verifier)&&payload.state===state;}catch{return false;}}
