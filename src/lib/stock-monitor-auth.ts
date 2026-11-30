export async function authorizedMonitor(req:Request){
 const secret=process.env.STOCK_MONITOR_SECRET,provided=req.headers.get("authorization")||"";
 if(!secret||secret.length<40||provided.length>200)return false;
 const expected=new TextEncoder().encode("Bearer "+secret),actual=new TextEncoder().encode(provided);
 const a=new Uint8Array(await crypto.subtle.digest("SHA-256",expected)),b=new Uint8Array(await crypto.subtle.digest("SHA-256",actual));
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff===0;
}
