import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { accountSql, belowLimit, digest, LONG_SESSION, passwordHash, passwordMatches, randomToken, SESSION, SHORT_SESSION, validToken, writeAllowed } from "@/lib/workspace-account";
import { isAdmin } from "@/auth";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"};
const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers});
const email=z.string().trim().toLowerCase().max(254).email();
const name=z.string().trim().min(1).max(120);
const password=z.string().min(1); // No composition rule or minimum other than non-empty; whole request size is bounded.
const input=z.discriminatedUnion("mode",[
  z.object({mode:z.literal("login"),email,password,remember:z.boolean()}).strict(),
  z.object({mode:z.literal("register"),email,name,password}).strict(),
  z.object({mode:z.literal("claim"),token:z.string().length(43),name,password}).strict(),
  z.object({mode:z.literal("logout")}).strict()
]);
const cookie={httpOnly:true,secure:true,sameSite:"lax" as const,path:"/"};
export async function POST(req:NextRequest) {
  if(!writeAllowed(req))return fail("invalid",403);
  const reader=req.body?.getReader();
  if(!reader)return fail("invalid",400);
  let size=0; const decoder=new TextDecoder(); let raw="";
  try {
    while(true) {
      const {done,value}=await reader.read(); if(done)break;
      size+=value.byteLength;
      if(size>8192){void reader.cancel().catch(()=>{});return fail("invalid",413);}
      raw+=decoder.decode(value,{stream:true});
    }
    const data=input.safeParse(JSON.parse(raw+decoder.decode()));
    if(!data.success)return fail("invalid",400);
    const body=data.data, sql=accountSql();
    const previous=req.cookies.get(SESSION)?.value;
    if(body.mode==="logout"){
      if(validToken(previous)) await sql`DELETE FROM atelier_sessions WHERE digest=${await digest(previous)}`;
      const response=NextResponse.json({ok:true},{headers});
      response.cookies.set(SESSION,"",{...cookie,maxAge:0});
      return response;
    }
    const ip=req.headers.get("cf-connecting-ip")||"local";
    if(!await belowLimit("ip",ip,body.mode==="login"?40:30))return fail("slow",429);
    let id:string; let remember=false;
    if(body.mode==="login"){
      if(!await belowLimit("login-email",body.email+"|"+ip,8))return fail("slow",429);
      if(!await belowLimit("login-account",body.email,25))return fail("slow",429);
      const [row]=await sql`SELECT id,password_hash FROM atelier_users WHERE email=${body.email}`;
      if(!await passwordMatches(body.password,row?.password_hash))return fail("credentials",401);
      id=row.id; remember=body.remember;
    }else if(body.mode==="register"){
      if(!await belowLimit("register-ip",ip,12))return fail("slow",429);
      if(isAdmin(body.email))return fail("register",409);
      const [row]=await sql`INSERT INTO atelier_users(email,name,password_hash)
        SELECT ${body.email},${body.name},${await passwordHash(body.password)}
        WHERE NOT EXISTS (SELECT 1 FROM atelier_admin_invites WHERE email=${body.email})
        ON CONFLICT (email) DO NOTHING RETURNING id`;
      if(!row)return fail("register",409);
      id=row.id;
    }else{
      if(!validToken(body.token))return fail("invite",400);
      const tokenHash=await digest(body.token);
      const [invite]=await sql`SELECT email FROM atelier_admin_invites WHERE digest=${tokenHash} AND used_at IS NULL AND expires_at>now()`;
      if(!invite || !isAdmin(invite.email))return fail("invite",400);
      const [row]=await sql`WITH invite AS (
        UPDATE atelier_admin_invites SET used_at=now()
        WHERE digest=${tokenHash} AND used_at IS NULL AND expires_at>now() RETURNING email
      )
      INSERT INTO atelier_users(email,name,password_hash,role)
      SELECT email,${body.name},${await passwordHash(body.password)},'admin' FROM invite
      ON CONFLICT (email) DO NOTHING RETURNING id`;
      if(!row)return fail("invite",400);
      id=row.id;
    }
    const token=randomToken(), expires=remember?LONG_SESSION:SHORT_SESSION;
    const key=await digest(token);
    await sql.transaction([
      ...(validToken(previous)?[sql`DELETE FROM atelier_sessions WHERE digest=${await digest(previous)}`]:[]),
      sql`INSERT INTO atelier_sessions(digest,user_id,expires_at) VALUES(${key},${id},now()+${expires}::int*interval '1 second')`
    ]);
    const response=NextResponse.json({ok:true},{headers});
    response.cookies.set(SESSION,token,{...cookie,...(remember?{maxAge:expires}:{})});
    return response;
  } catch(error) {
    if(error instanceof SyntaxError)return fail("invalid",400);
    // Do not log payloads or DB driver errors containing parameter values.
    console.error("Workspace account request failed");
    return fail("unavailable",503);
  }
}
