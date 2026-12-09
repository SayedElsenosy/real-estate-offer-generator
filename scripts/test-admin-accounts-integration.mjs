// Run against an isolated in-memory PostgreSQL (PGlite). No production access.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import ts from "typescript";
import {z} from "zod";
const require=createRequire(import.meta.url);
const {PGlite}=process.env.PGLITE_MODULE
 ? await import(pathToFileURL(process.env.PGLITE_MODULE).href)
 : await import("@electric-sql/pglite");
const db=new PGlite();
for(const m of ["20261209105000_atelier_accounts","20261209125200_atelier_manage_accounts"]){
 await db.exec(await readFile("prisma/migrations/"+m+"/migration.sql","utf8"));
}
const ownerEmail="owner@example.test", adminEmail="other@example.test";
const origin="https://workspace.example.test";
process.env.DATABASE_URL="postgres://unused";
process.env.AUTH_SECRET="local-regression-test-only-key-must-never-be-used-in-production";
let activeCookie="";
const sql=(parts,...values)=>{
 const query={text:"",args:[]};
 function step(parts,values){
  for(let i=0;i<parts.length;i++){
   query.text+=parts[i];if(i===values.length)continue;
   const val=values[i];if(val&&typeof val==="object"&&val.template)step(val.template,val.values);
   else{query.args.push(val);query.text+="$"+query.args.length;}
  }
 }
 step(parts,values);
 return {template:parts,values,query,then(resolve,reject){return db.query(query.text,query.args).then(v=>v.rows).then(resolve,reject);}};
};
sql.transaction=queries=>db.transaction(tx=>Promise.all(queries.map(q=>tx.query(q.query.text,q.query.args).then(r=>r.rows))));
class NxResponse extends Response {
 cookies={set:(name,value,opts)=>this.headers.set("Set-Cookie",name+"="+value+(opts.maxAge!==undefined?"; Max-Age="+opts.maxAge:""))};
 static json(value,init){return new NxResponse(JSON.stringify(value),init);}
}
async function load(path, injected){
 const raw=await readFile(path,"utf8");
 const js=ts.transpileModule(raw,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2023}}).outputText;
 const mod={exports:{}};
 new Function("exports","require","module",js)(mod.exports,(n)=>n in injected?injected[n]:require(n),mod);
 return mod.exports;
}
const lib=await load("src/lib/workspace-account.ts",{
 "@neondatabase/serverless":{neon:()=>sql},
 "next/headers":{cookies:async()=>({get:()=>activeCookie?{value:activeCookie}:undefined})},
 "@/lib/shared-access":{sharedOwnerEmail:()=>ownerEmail},
 "@/lib/public-data":{readSharedOwner:()=>null}
});
const auth=await load("src/app/api/workspace-account/route.ts",{"next/server":{NextResponse:NxResponse},"@/lib/workspace-account":lib,"@/auth":{isAdmin:x=>x===ownerEmail},zod:{z}});
const panel=await load("src/app/api/admin/accounts/route.ts",{"@/lib/workspace-account":lib,"@/lib/shared-access":{sharedOwnerEmail:()=>ownerEmail},zod:{z}});
const tok=(r)=>r.headers.get("Set-Cookie")?.match(/^[^=]+=([^;]*)/)?.[1]||"";
function req(path,{body,cookie="",requestOrigin=origin}={}){
 const r=new Request(origin+path,body?{method:"POST",body:JSON.stringify(body),headers:{"content-type":"application/json",origin:requestOrigin}}:{});
 r.cookies={get:()=>cookie?{value:cookie}:undefined};
 return r;
}
const post=(body,cookie)=>auth.POST(req("/api/workspace-account",{body,cookie}));
const manage=async(body,expected=200)=>{
 const r=await panel.POST(req("/api/admin/accounts",{body}));const b=await r.json();assert.equal(r.status,expected,JSON.stringify(b));return b;
};
const users=async(query="")=>{
 const r=await panel.GET(req("/api/admin/accounts"+query));const b=await r.json();assert.equal(r.status,200,JSON.stringify(b));return b;
};
const get=(q)=>panel.GET(req("/api/admin/accounts"+q));
assert.equal((await get("")).status,403);
const invitation=lib.randomToken();
await sql`INSERT INTO atelier_admin_invites(digest,email,expires_at) VALUES(${await lib.digest(invitation)},${ownerEmail},now()+interval '1 hour')`;
const claimed=await post({mode:"claim",token:invitation,name:"Owner",password:"p"});
assert.equal(claimed.status,200);const ownerSession=tok(claimed);activeCookie=ownerSession;
assert.equal((await lib.currentWorkspaceAccount()).role,"admin");
const owner=(await users()).rows[0];assert.equal(owner.protected,true);
assert.equal((await post({mode:"claim",token:invitation,name:"Other",password:"q"})).status,400);
await manage({action:"status",id:owner.id,enabled:false},403);
const a=await manage({action:"create",name:"Other Admin",email:adminEmail,role:"admin"});
assert.match(a.link,/^\/login#password=/);
const user=(await users("?q=other&status=pending")).rows[0];
assert.equal(user.pending,true);assert.equal(user.sessions,0);assert.equal(user.email,adminEmail);
assert(!JSON.stringify(user).includes("password_hash"));
assert.equal((await post({mode:"login",email:adminEmail,password:"x",remember:false})).status,401);
const passToken=a.link.split("=")[1];
const redeemed=await post({mode:"password",token:passToken,password:"x"});
assert.equal(redeemed.status,200);const first=tok(redeemed);
assert.equal((await post({mode:"password",token:passToken,password:"y"})).status,400);
activeCookie=first;
assert.equal((await lib.currentWorkspaceAccount()).role,"admin");assert.equal((await get("")).status,403);
activeCookie=ownerSession;
await manage({action:"edit",id:user.id,name:"Sales",email:"sales@example.test",role:"member"});
activeCookie=first;assert.equal(await lib.currentWorkspaceAccount(),null);
const logged=await post({mode:"login",email:"sales@example.test",password:"x",remember:true});
assert.equal(logged.status,200);assert.match(logged.headers.get("Set-Cookie"),/Max-Age=2592000/);
activeCookie=tok(logged);assert.equal((await lib.currentWorkspaceAccount()).role,"member");
assert.equal((await get("")).status,403);
activeCookie=ownerSession;
const reset=(await manage({action:"password",id:user.id})).link.split("=")[1];
const newer=(await manage({action:"password",id:user.id})).link.split("=")[1];
assert.equal((await post({mode:"password",token:reset,password:"y"})).status,400);
assert.equal((await post({mode:"password",token:newer,password:"y"})).status,200);
activeCookie=tok(logged);assert.equal(await lib.currentWorkspaceAccount(),null);
activeCookie=ownerSession;
const before=(await users("?q=sales")).rows[0];assert.equal(before.last_login_at!==null,true);assert.equal(before.sessions,1);
await manage({action:"status",id:user.id,enabled:false});
assert.equal((await users("?status=disabled")).rows[0].sessions,0);
assert.equal((await post({mode:"login",email:"sales@example.test",password:"y",remember:false})).status,401);
await manage({action:"status",id:user.id,enabled:true});
const reenabled=await post({mode:"login",email:"sales@example.test",password:"y",remember:false});assert.equal(reenabled.status,200);
await manage({action:"sessions",id:user.id});
activeCookie=tok(reenabled);assert.equal(await lib.currentWorkspaceAccount(),null);
activeCookie=ownerSession;
const history=(await users("?id="+user.id)).history.map(e=>e.action);
for(const event of ["create","edit","disable","enable","password","sessions"])assert(history.includes(event));
assert.equal((await panel.POST(req("/api/admin/accounts",{body:{action:"sessions",id:user.id},requestOrigin:"https://untrusted.example.test"}))).status,403);
console.log("PASS: owner-only accounts, one-time setup and reset, protected owner, role changes, fixed remember expiry, revoke, suspend/reactivate, activity and audit");

const report=await load("src/lib/account-report.ts",{"@/lib/workspace-account":lib});
const ownerRoute=await load("src/app/api/admin/account-overview/route.ts",{
 "@/lib/workspace-account":lib,"@/lib/shared-access":{sharedOwnerEmail:()=>ownerEmail},"@/lib/account-report":report
});
const receiptLib=await load("src/lib/pdf-activity-receipt.ts",{jose:await import("jose")});
const activity=await load("src/app/api/workspace-activity/route.ts",{
 "@/lib/workspace-account":lib,"@/lib/pdf-activity-receipt":receiptLib,zod:{z}
});
const [member]=await sql`SELECT id FROM atelier_users WHERE email='sales@example.test'`;
const [realOwner]=await sql`SELECT id FROM atelier_users WHERE email=${ownerEmail}`;
const [other]=await sql`INSERT INTO atelier_users(email,name,password_hash)
 VALUES('inactive@example.test','Inactive member','!') RETURNING id`;
await Promise.all([lib.markAccountActivity(member.id,"visited"),lib.markAccountActivity(member.id,"visited"),
 lib.markAccountActivity(realOwner.id,"visited"),lib.markAccountActivity(realOwner.id,"made_offer")]);
await sql`INSERT INTO atelier_account_daily(user_id,day,visited,made_offer)
 VALUES(${member.id},(now() AT TIME ZONE 'Africa/Cairo')::date-1,true,false),
 (${other.id},(now() AT TIME ZONE 'Africa/Cairo')::date-8,true,true)`;
const fresh=await post({mode:"login",email:"sales@example.test",password:"y",remember:true});
assert.equal(fresh.status,200);activeCookie=tok(fresh);
assert.equal((await ownerRoute.GET(req("/api/admin/account-overview?days=7"))).status,403);
const valid=await receiptLib.pdfActivityReceipt(member.id), wrong=await receiptLib.pdfActivityReceipt(realOwner.id);
const ack=receipt=>activity.POST(req("/api/workspace-activity",{body:{receipt}}));
assert.equal((await ack(wrong)).status,400);
assert.equal((await ack(valid)).status,204);
assert.equal((await ack(valid)).status,204);
activeCookie=ownerSession;
const weekly=await (await ownerRoute.GET(req("/api/admin/account-overview?days=7"))).json();
assert.deepEqual([weekly.registered,weekly.active,weekly.returning,weekly.generators],[2,1,1,1]);
assert.equal(weekly.rows.find(x=>x.id===member.id).offer_days,1);
assert.equal(weekly.rows.find(x=>x.id===member.id).visit_days,2);
assert.equal(weekly.rows.find(x=>x.id===other.id).visit_days,0);
assert.equal((await report.readAccountReport(1,1,false)).returning,0);
assert.equal((await report.readAccountReport(30,1,false)).active,2);
assert.equal((await report.readAccountReport(30,1,false)).rows,null);
console.log("PASS: signed PDF receipt, per-account daily dedupe, date windows, administrator exclusion and protected account detail");
await db.close();
