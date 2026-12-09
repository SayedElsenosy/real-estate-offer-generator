import {auth,authReady,isAdmin} from "@/auth";
import {currentWorkspaceAccount} from "@/lib/workspace-account";
import {issueBrokerCode,validChallenge} from "@/lib/broker-admin-code";
const callback="https://cairo-plaza-broker-automation.vercel.app/api/admin-callback";
export const dynamic="force-dynamic";
function redirectTo(state:string,params:Record<string,string>){const u=new URL(callback);u.search=new URLSearchParams({state,...params}).toString();return new Response(null,{status:303,headers:{Location:u.toString(),"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});}
export async function GET(req:Request){const u=new URL(req.url),state=u.searchParams.get("state"),challenge=u.searchParams.get("challenge");if(!validChallenge(state)||!validChallenge(challenge))return new Response("Invalid login request",{status:400});try{const account=await currentWorkspaceAccount();if(account?.role!=="admin"){const session=authReady?await auth():null;if(!session?.user?.email||!isAdmin(session.user.email))return redirectTo(state,{error:"owner_login_required"});}return redirectTo(state,{code:await issueBrokerCode(challenge,state)});}catch{return redirectTo(state,{error:"unavailable"});}}
