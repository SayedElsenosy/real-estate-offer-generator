import {issueOffer} from "@/lib/issue-offer";
import {NextRequest,NextResponse} from "next/server";
export const runtime="nodejs";
export const maxDuration=60;
export async function POST(req:NextRequest){return issueOffer(req);}
export async function GET(){return NextResponse.json({error:"Offer history is disabled. Downloaded proposals are not stored."},{status:410,headers:{"Cache-Control":"no-store"}});}
