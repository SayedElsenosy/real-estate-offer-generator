import assert from "node:assert/strict";
const base=process.argv[2];
if(!base)throw Error("Supply the authorized Worker URL.");
async function test(path,expected,{method="GET",body,origin=base,cookie,re}={}){
 const headers={...(body?{"Content-Type":"application/json","Origin":origin}:{}),...(cookie?{Cookie:cookie}:{})};
 const r=await fetch(base+path,{method,headers,body:body&&JSON.stringify(body),redirect:"manual",signal:AbortSignal.timeout(18000)});
 const payload=re?await r.text():"";
 assert.equal(r.status,expected,path+" "+payload.slice(0,120));
 if(re)assert.match(payload,re);
 console.log("PASS",method,path,r.status);
 return r;
}
const login=await test("/login",200,{re:/workspace-login\.js/});
assert.match(login.headers.get("content-security-policy")||"",/frame-ancestors 'none'/);
await test("/workspace-login.js",200,{re:/تفعيل حساب الإدارة/});
const root=await test("/",307);
assert.match(root.headers.get("location")||"",/\/studio$/);
assert.equal(root.headers.has("set-cookie"),false);
await test("/api/studio/bootstrap",401,{cookie:"offer_atelier_shared=expired"});
await test("/api/inventory?projectId=cairo-plaza",401);
await test("/api/admin/account-overview",403);
await test("/api/access",410,{method:"POST",body:{}});
await test("/offer",200);
await test("/api/customer-offer/view",410,{method:"POST",body:{token:"synthetic-not-a-valid-offer-token"}});
await test("/api/broker/v2/catalog",401);
await test("/api/workspace-account",403,{method:"POST",body:{mode:"logout"},origin:"https://example.invalid"});
if(process.env.PROBE_PASSWORD==="1")await test("/api/workspace-account",401,{method:"POST",body:{mode:"login",email:`qa.${crypto.randomUUID()}@example.com`,password:"a",remember:false}});
