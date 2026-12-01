import {neon} from "@neondatabase/serverless";
import {sendPush} from "@/lib/web-push-crypto";
import {unitKey} from "@/lib/unit-code";
function sql(){const url=process.env.DATABASE_URL;if(!url)throw Error("Database unavailable");return neon(url);}
export type Follow={project:string;unit:string;floor:string};
export async function subscriptionId(endpoint:string){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(endpoint));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");}
export async function saveSubscription(endpoint:string,p256dh:string,auth:string,follows:Follow[],language:string){
 const id=await subscriptionId(endpoint);
 await sql().query(`INSERT INTO atelier_push_subscriptions(id,endpoint,p256dh,auth_key,follows,language,last_notice_id)
 VALUES($1,$2,$3,$4,$5::jsonb,$6,coalesce((SELECT max(id) FROM atelier_notifications),0))
 ON CONFLICT(id) DO UPDATE SET endpoint=EXCLUDED.endpoint,p256dh=EXCLUDED.p256dh,auth_key=EXCLUDED.auth_key,follows=EXCLUDED.follows,language=EXCLUDED.language,enabled=true,updated_at=now(),last_notice_id=CASE WHEN atelier_push_subscriptions.enabled THEN atelier_push_subscriptions.last_notice_id ELSE EXCLUDED.last_notice_id END`,[id,endpoint,p256dh,auth,JSON.stringify(follows),language]);
}
export async function disableSubscription(endpoint:string){await sql().query("UPDATE atelier_push_subscriptions SET enabled=false,updated_at=now() WHERE id=$1",[await subscriptionId(endpoint)]);}
export async function dispatchPushBatch(){
 const db=sql();
 const rows=await db.query(`WITH target AS (SELECT id FROM atelier_push_subscriptions WHERE enabled AND next_attempt_at<=now() AND last_notice_id<coalesce((SELECT max(id) FROM atelier_notifications),0) ORDER BY next_attempt_at LIMIT 6 FOR UPDATE SKIP LOCKED)
 UPDATE atelier_push_subscriptions s SET next_attempt_at=now()+interval '5 minutes' FROM target WHERE s.id=target.id RETURNING s.id,s.endpoint,s.p256dh,s.auth_key,s.follows,s.language,s.last_notice_id::text`) as {id:string;endpoint:string;p256dh:string;auth_key:string;follows:Follow[];language:string;last_notice_id:string}[];
 const max=await db.query("SELECT coalesce(max(id),0)::text AS id FROM atelier_notifications") as {id:string}[];const upto=max[0]?.id||"0";
 let sent=0,failed=0;
 for(const r of rows){
 try{
 const notices=await db.query("SELECT project_id,unit_code,floor FROM atelier_notifications WHERE id>$1::bigint AND id<=$2::bigint AND created_at>now()-interval '24 hours' ORDER BY id DESC LIMIT 500",[r.last_notice_id,upto]) as {project_id:string;unit_code:string;floor:string}[];
 const match=notices.some(n=>!r.follows.length||r.follows.some(f=>f.project===n.project_id&&(!f.unit||unitKey(f.unit)===unitKey(n.unit_code))&&(!f.floor||f.floor===n.floor)));
 if(match){
 const message=JSON.stringify({title:"Offer Atelier",body:r.language==="ar"?"فيه تحديثات جديدة في المخزون. افتح السيستم لمراجعتها.":"New inventory updates. Open the workspace to review.",url:"/studio",tag:"atelier-inventory"});
 const status=await sendPush(r.endpoint,r.p256dh,r.auth_key,message);
 if(status===404||status===410){await db.query("UPDATE atelier_push_subscriptions SET enabled=false WHERE id=$1",[r.id]);continue;}
 if(status<200||status>=300){failed++;continue;}sent++;
 }
 await db.query("UPDATE atelier_push_subscriptions SET last_notice_id=greatest(last_notice_id,$2::bigint),next_attempt_at=now() WHERE id=$1",[r.id,upto]);
 }catch{failed++;}
 }
 return {processed:rows.length,sent,failed};
}
