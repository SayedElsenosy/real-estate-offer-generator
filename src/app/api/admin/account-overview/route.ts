import { accountSql, currentWorkspaceAccount } from "@/lib/workspace-account";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private,no-store"};
export async function GET(){
  if((await currentWorkspaceAccount())?.role!=="admin")return Response.json({error:"Forbidden"},{status:403,headers});
  const [row]=await accountSql()`SELECT
    (SELECT count(*)::int FROM atelier_users WHERE role='member') AS registered,
    count(DISTINCT d.user_id) FILTER (WHERE d.visited)::int AS active,
    count(DISTINCT d.user_id) FILTER (WHERE d.made_offer)::int AS generators
    FROM atelier_account_daily d JOIN atelier_users u ON u.id=d.user_id
    WHERE d.day >= (now() AT TIME ZONE 'Africa/Cairo')::date-6 AND u.role='member'`;
  return Response.json(row,{headers});
}
