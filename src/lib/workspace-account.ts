import { neon } from "@neondatabase/serverless";
import { cookies } from "next/headers";
import { sharedOwnerEmail } from "@/lib/shared-access";
import { readSharedOwner } from "@/lib/public-data";

export const SESSION = "__Host-atelier_session";
export const LONG_SESSION = 30 * 86400;
export const SHORT_SESSION = 12 * 3600;
export type WorkspaceAccount = { id:string; email:string; name:string; role:"admin"|"member" };
const enc = new TextEncoder();
const b64 = (bytes:Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
export const randomToken = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export const validToken = (token:unknown): token is string => typeof token==="string" && /^[A-Za-z0-9_-]{43}$/.test(token);
export async function digest(token:string) {
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(token)));
  return Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("");
}
export function accountSql() {
  const url=process.env.DATABASE_URL;
  if (!url) throw new Error("Workspace database is not configured");
  return neon(url);
}
export function writeAllowed(req:Request) {
  return req.headers.get("origin") === new URL(req.url).origin &&
    req.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() === "application/json";
}
// A server-only pepper adds protection against offline guessing after a database-only leak.
async function pepper(value:string, context:string) {
  const secret=process.env.ATELIER_ACCOUNT_SECRET || process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if(!secret) throw new Error("Workspace secret is not configured");
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return crypto.subtle.sign("HMAC",key,enc.encode("atelier/account/v1/"+context+"/"+value));
}
const STEPS=100_000;
export async function passwordHash(password:string, salt=b64(crypto.getRandomValues(new Uint8Array(16)))) {
  const material=await crypto.subtle.importKey("raw",await pepper(password,"password"),"PBKDF2",false,["deriveBits"]);
  const result=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:enc.encode(salt),iterations:STEPS},material,256);
  return "v1."+salt+"."+b64(new Uint8Array(result));
}
export async function passwordMatches(password:string, stored:string|undefined) {
  const salt=stored?.split(".")[1] || "AAAAAAAAAAAAAAAAAAAAAA";
  const candidate=await passwordHash(password,salt);
  const target=stored || "v1.AAAAAAAAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  let difference=target.length ^ candidate.length;
  for(let i=0;i<candidate.length;i++) difference |= candidate.charCodeAt(i) ^ (target.charCodeAt(i)||0);
  return Boolean(stored && difference===0);
}
export async function belowLimit(kind:string, raw:string, limit:number) {
  const scope=b64(new Uint8Array(await pepper(raw,"rate/"+kind)));
  const bucket=Math.floor(Date.now()/900_000);
  const sql=accountSql();
  const [row]=await sql`INSERT INTO atelier_account_limits(scope,bucket,hits) VALUES(${scope},${bucket},1)
    ON CONFLICT (scope,bucket) DO UPDATE SET hits=atelier_account_limits.hits+1
    WHERE atelier_account_limits.hits < ${limit} RETURNING hits`;
  return !!row;
}
export async function currentWorkspaceAccount():Promise<WorkspaceAccount|null> {
  const token=(await cookies()).get(SESSION)?.value;
  if(!validToken(token)) return null;
  const sql=accountSql();
  const [row]=await sql`SELECT u.id,u.email,u.name,u.role FROM atelier_sessions s
    JOIN atelier_users u ON u.id=s.user_id WHERE s.digest=${await digest(token)} AND s.expires_at>now() AND u.disabled_at IS NULL AND s.epoch=u.session_epoch`;
  return row as WorkspaceAccount | undefined || null;
}
export async function workspaceInventoryOwner() {
  const email=sharedOwnerEmail();
  return email ? readSharedOwner(email) : null;
}
export async function markAccountActivity(id:string, event:"visited"|"made_offer", occurredAt?:string) {
  try {
    const sql=accountSql();
    await sql`INSERT INTO atelier_account_daily(user_id,day,visited,made_offer)
      VALUES(${id}, (coalesce(${occurredAt??null}::timestamptz,now()) AT TIME ZONE 'Africa/Cairo')::date,${event==="visited"},${event==="made_offer"})
      ON CONFLICT (user_id,day) DO UPDATE SET visited=atelier_account_daily.visited OR excluded.visited,
      made_offer=atelier_account_daily.made_offer OR excluded.made_offer
      WHERE (excluded.visited AND NOT atelier_account_daily.visited) OR (excluded.made_offer AND NOT atelier_account_daily.made_offer)`;
    return true;
  } catch { return false; /* usage must never break the sales workflow */ }
}
