import { z } from "zod";
import { accountSql, currentWorkspaceAccount, digest, randomToken, writeAllowed } from "@/lib/workspace-account";
import { sharedOwnerEmail } from "@/lib/shared-access";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff"};
const fail=(error:string,status:number)=>Response.json({error},{status,headers});
const role=z.enum(["member","admin"]), id=z.uuid();
const email=z.string().trim().toLowerCase().max(254).email(), name=z.string().trim().min(1).max(120);
const operation=z.discriminatedUnion("action",[
 z.object({action:z.literal("create"),name,email,role}).strict(),
 z.object({action:z.literal("edit"),id,name,email,role}).strict(),
 z.object({action:z.literal("status"),id,enabled:z.boolean()}).strict(),
 z.object({action:z.literal("sessions"),id}).strict(),
 z.object({action:z.literal("password"),id}).strict()
]);
async function owner(){
 const configured=sharedOwnerEmail();
 const session=await currentWorkspaceAccount();
 return session?.role==="admin"&&configured&&session.email===configured ? session : null;
}
export async function GET(req:Request){
 try{
  const actor=await owner();
  if(!actor)return fail("forbidden",403);
  const url=new URL(req.url), target=url.searchParams.get("id");
  const sql=accountSql();
  if(target){
   if(!id.safeParse(target).success)return fail("invalid",400);
   const history=await sql`SELECT a.action,a.at,u.name AS actor FROM atelier_account_audit a
     JOIN atelier_users u ON u.id=a.actor_id WHERE a.target_id=${target} ORDER BY a.at DESC,a.id DESC LIMIT 12`;
   return Response.json({history},{headers});
  }
  const search=(url.searchParams.get("q")||"").trim().slice(0,120).toLowerCase();
  const page=Math.max(1,Math.min(10000,Number.parseInt(url.searchParams.get("page")||"1",10)||1));
  const filter=url.searchParams.get("status")||"all";
  if(!["all","active","disabled","pending"].includes(filter))return fail("invalid",400);
  const rows=await sql`WITH matched AS (
    SELECT u.id,u.name,u.email,u.role,u.created_at,u.last_login_at,
      u.disabled_at IS NOT NULL AS disabled,u.password_hash='!' AS pending,
      u.id=${actor.id}::uuid AS protected,u.session_epoch,count(*) OVER()::int AS total
    FROM atelier_users u
    WHERE (${search}='' OR strpos(lower(u.name),${search})>0 OR strpos(u.email,${search})>0)
    AND (${filter}='all' OR (${filter}='disabled' AND u.disabled_at IS NOT NULL)
      OR (${filter}='pending' AND u.disabled_at IS NULL AND u.password_hash='!')
      OR (${filter}='active' AND u.disabled_at IS NULL AND u.password_hash<>'!'))
    ORDER BY u.created_at DESC,u.id DESC LIMIT 25 OFFSET ${(page-1)*25}
   )
   SELECT id,name,email,role,created_at,last_login_at,disabled,pending,protected,total,
      (SELECT count(*)::int FROM atelier_sessions s WHERE s.user_id=m.id AND s.epoch=m.session_epoch AND s.expires_at>now()) AS sessions,
      (SELECT max(d.day)::text FROM atelier_account_daily d WHERE d.user_id=m.id AND d.visited) AS last_visit,
      (SELECT count(*)::int FROM atelier_account_daily d WHERE d.user_id=m.id AND d.made_offer) AS offer_days
   FROM matched m ORDER BY created_at DESC,id DESC`;
  return Response.json({rows:rows.map(({total,...v})=>v),total:rows[0]?.total??0,page},{headers});
 }catch{return fail("unavailable",503);}
}
export async function POST(req:Request){
 if(!writeAllowed(req))return fail("invalid",403);
 try{
  const actor=await owner();
  if(!actor)return fail("forbidden",403);
  const reader=req.body?.getReader();
  if(!reader)return fail("invalid",400);
  let raw="",length=0;const decoder=new TextDecoder();
  for(;;){
   const part=await reader.read();if(part.done)break;
   length+=part.value.byteLength;
   if(length>4096){void reader.cancel().catch(()=>{});return fail("invalid",413);}
   raw+=decoder.decode(part.value,{stream:true});
  }
  const parsed=operation.safeParse(JSON.parse(raw+decoder.decode()));
  if(!parsed.success)return fail("invalid",400);
  const op=parsed.data,sql=accountSql();
  if(("id" in op&&op.id===actor.id)||("email" in op&&op.email===actor.email))return fail("protected",403);
  if(op.action==="create"){
   const token=randomToken();
   const [row]=await sql`WITH u AS (
    INSERT INTO atelier_users(email,name,role,password_hash) VALUES(${op.email},${op.name},${op.role},'!')
    ON CONFLICT(email) DO NOTHING RETURNING id,session_epoch
   ), link AS (
    INSERT INTO atelier_password_links(user_id,digest,epoch,expires_at)
    SELECT id,${await digest(token)},session_epoch,now()+interval '24 hours' FROM u
   )
   INSERT INTO atelier_account_audit(actor_id,target_id,action) SELECT ${actor.id},id,'create' FROM u RETURNING id`;
   return row?Response.json({ok:true,link:"/login#password="+token},{headers}):fail("email",409);
  }
  if(op.action==="password"){
   const token=randomToken();
   const [row]=await sql`WITH u AS (
    SELECT id,session_epoch FROM atelier_users WHERE id=${op.id} AND id<>${actor.id} AND disabled_at IS NULL FOR UPDATE
   ), link AS (
    INSERT INTO atelier_password_links(user_id,digest,epoch,expires_at)
    SELECT id,${await digest(token)},session_epoch,now()+interval '24 hours' FROM u
    ON CONFLICT(user_id) DO UPDATE SET digest=excluded.digest,epoch=excluded.epoch,expires_at=excluded.expires_at,used_at=NULL
   )
   INSERT INTO atelier_account_audit(actor_id,target_id,action) SELECT ${actor.id},id,'password' FROM u RETURNING id`;
   return row?Response.json({ok:true,link:"/login#password="+token},{headers}):fail("unavailable-account",409);
  }
  // Incrementing the epoch invalidates every outstanding session and password
  // link when the login identity, role or access status changes.
  const update=op.action==="edit"
   ? sql`UPDATE atelier_users SET name=${op.name}, email=${op.email}, role=${op.role},
      session_epoch=session_epoch+CASE WHEN email<>${op.email} OR role<>${op.role} THEN 1 ELSE 0 END
      WHERE id=${op.id} AND id<>${actor.id}
        AND NOT EXISTS(SELECT 1 FROM atelier_users v WHERE v.email=${op.email} AND v.id<>${op.id}) RETURNING id`
   :op.action==="status"
    ? sql`UPDATE atelier_users SET disabled_at=CASE WHEN ${op.enabled} THEN NULL ELSE COALESCE(disabled_at,now()) END,
        session_epoch=session_epoch+1 WHERE id=${op.id} AND id<>${actor.id} RETURNING id`
    :sql`UPDATE atelier_users SET session_epoch=session_epoch+1 WHERE id=${op.id} AND id<>${actor.id} RETURNING id`;
  const label=op.action==="status"?(op.enabled?"enable":"disable"):op.action;
  const [row]=await sql`WITH u AS (${update})
   INSERT INTO atelier_account_audit(actor_id,target_id,action) SELECT ${actor.id},id,${label} FROM u RETURNING id`;
  return row?Response.json({ok:true},{headers}):fail(op.action==="edit"?"email":"unavailable-account",409);
 }catch(error){
  if(error instanceof SyntaxError)return fail("invalid",400);
  if(error&&typeof error==="object"&&"code" in error&&error.code==="23505")return fail("email",409);
  return fail("unavailable",503);
 }
}
