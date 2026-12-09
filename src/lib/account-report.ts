import { accountSql } from "@/lib/workspace-account";
export async function readAccountReport(days:1|7|30|90,page:number,details:boolean) {
 const sql=accountSql();
 const [summary]=await sql`WITH bounds AS (
   SELECT (now() AT TIME ZONE 'Africa/Cairo')::date AS end_date
 ), metrics AS (
   SELECT d.user_id,count(*) FILTER (WHERE d.visited)::int AS visit_days,
    bool_or(d.made_offer) AS made_offer
   FROM atelier_account_daily d JOIN atelier_users u ON u.id=d.user_id
   CROSS JOIN bounds b WHERE u.role='member' AND d.day BETWEEN b.end_date-(${days}::int-1) AND b.end_date
   GROUP BY d.user_id
 ) SELECT (SELECT count(*)::int FROM atelier_users WHERE role='member') AS registered,
  count(*) FILTER (WHERE visit_days>0)::int AS active,
  count(*) FILTER (WHERE visit_days>1)::int AS returning,
  count(*) FILTER (WHERE made_offer)::int AS generators,
  ((SELECT end_date FROM bounds)-(${days}::int-1))::text AS period_start,
  (SELECT end_date::text FROM bounds) AS period_end,
  (SELECT min(d.day)::text FROM atelier_account_daily d JOIN atelier_users u ON u.id=d.user_id WHERE u.role='member') AS first_data
  FROM metrics`;
 const rows=details?await sql`WITH bounds AS (
   SELECT (now() AT TIME ZONE 'Africa/Cairo')::date AS end_date
 ), metrics AS (
   SELECT d.user_id,count(*) FILTER (WHERE d.visited)::int AS visit_days,
    count(*) FILTER (WHERE d.made_offer)::int AS offer_days,
    max(d.day) FILTER (WHERE d.visited OR d.made_offer)::text AS last_active
    FROM atelier_account_daily d CROSS JOIN bounds b
    WHERE d.day BETWEEN b.end_date-(${days}::int-1) AND b.end_date GROUP BY d.user_id
 ) SELECT u.id,u.name,u.email,u.disabled_at IS NOT NULL AS disabled,
  coalesce(m.visit_days,0) AS visit_days,coalesce(m.offer_days,0) AS offer_days,m.last_active
  FROM atelier_users u LEFT JOIN metrics m ON m.user_id=u.id WHERE u.role='member'
  ORDER BY m.last_active DESC NULLS LAST,lower(u.name),u.id LIMIT 25 OFFSET ${(page-1)*25}`:null;
 return {...summary,rows,page,days};
}
