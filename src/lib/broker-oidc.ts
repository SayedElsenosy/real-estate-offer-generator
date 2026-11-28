import {createLocalJWKSet,jwtVerify,type JSONWebKeySet,type JWTVerifyGetKey} from "jose";
const team="sayed-elsenosys-projects";
const project="cairo-plaza-broker-automation";
const issuer="https://oidc.vercel.com/"+team;
const audience="https://vercel.com/"+team;
const subject="owner:"+team+":project:"+project+":environment:production";
let cached:{keys:JSONWebKeySet;until:number}|undefined;
async function publicKeys(){
 if(cached&&Date.now()<cached.until)return createLocalJWKSet(cached.keys);
 const res=await fetch(issuer+"/.well-known/jwks",{redirect:"manual",cache:"no-store"});
 if(!res.ok)throw Error("Identity verification unavailable");
 const body=await res.text();
 if(body.length>100000)throw Error("Unexpected JWKS size");
 const keys=JSON.parse(body) as JSONWebKeySet;
 if(!Array.isArray(keys.keys)||!keys.keys.length)throw Error("No signing keys");
 cached={keys,until:Date.now()+300000};
 return createLocalJWKSet(keys);
}
export async function verifyBrokerIdentity(token:string,keyset?:JWTVerifyGetKey){
 if(typeof token!=="string"||token.length>8000||token.split(".").length!==3)return false;
 try{
  const {payload}=await jwtVerify(token,keyset??await publicKeys(),{issuer,audience,subject,algorithms:["RS256"],requiredClaims:["exp","iat","nbf"],clockTolerance:5,maxTokenAge:"65m"});
  return payload.owner_id==="team_kiiBwj5J44iL1s9QTzzXbXkQ"&&payload.project_id==="prj_U1bS1alMOmq4pvGcCaXHY5Ym9zjL"&&payload.owner===team&&payload.project===project&&payload.environment==="production";
 }catch{return false;}
}
