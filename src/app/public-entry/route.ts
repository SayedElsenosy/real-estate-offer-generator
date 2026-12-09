export const dynamic="force-dynamic";
export function GET(req:Request) { return Response.redirect(new URL("/studio",req.url),303); }
