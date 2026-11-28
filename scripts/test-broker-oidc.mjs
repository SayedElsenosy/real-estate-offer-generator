import assert from 'node:assert/strict';
import {generateKeyPair,SignJWT,exportJWK,createLocalJWKSet} from 'jose';
import {verifyBrokerIdentity} from '../src/lib/broker-oidc.ts';
const {publicKey,privateKey}=await generateKeyPair('RS256',{extractable:true});
const key={...await exportJWK(publicKey),kid:'test',alg:'RS256'};
const jwks=createLocalJWKSet({keys:[key]});
const claims={owner:'sayed-elsenosys-projects',project:'cairo-plaza-broker-automation',owner_id:'team_kiiBwj5J44iL1s9QTzzXbXkQ',project_id:'prj_U1bS1alMOmq4pvGcCaXHY5Ym9zjL',environment:'production'};
const issuer='https://oidc.vercel.com/sayed-elsenosys-projects',aud='https://vercel.com/sayed-elsenosys-projects',sub='owner:sayed-elsenosys-projects:project:cairo-plaza-broker-automation:environment:production';
async function signed(extra={},subject=sub,audience=aud,expiration='1h'){
 return new SignJWT({...claims,...extra}).setProtectedHeader({alg:'RS256',kid:'test'}).setIssuer(issuer).setAudience(audience).setSubject(subject).setIssuedAt().setNotBefore('0s').setExpirationTime(expiration).sign(privateKey);
}
assert.equal(await verifyBrokerIdentity(await signed(),jwks),true);
for(const token of [await signed({environment:'preview'}),await signed({project_id:'other'}),await signed({owner_id:'other'}),await signed({},'wrong'),await signed({},sub,'wrong'),await signed({},sub,aud,'-1h'),'bad'])assert.equal(await verifyBrokerIdentity(token,jwks),false);
console.log('PASS: signed identity, immutable project/team claims, production only, expiry, wrong audience and subject rejected');
