export const dynamic="force-dynamic";
export function GET(req:Request) { return Response.redirect(new URL("/login",req.url),303); }
export function POST() { return new Response(null,{status:410,headers:{"Cache-Control":"no-store"}}); }
export function DELETE() { return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}}); }
