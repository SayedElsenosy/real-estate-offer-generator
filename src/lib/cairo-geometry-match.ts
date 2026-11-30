// Geometry identifiers remain the original engineering codes; commercial
// codes can differ. Explicit renames verified against Cairo Plaza 15-11.
// Never equate SH and SR globally: they can be distinct neighboring units.
export function cairoCodeKey(code:string):string {
  const key=String(code).normalize("NFKC").trim().toUpperCase().replace(/\s+/g,"")
    .replace(/\/(\d+)-([A-Z])$/,"/$1$2").replace(/\/0+(\d)/g,"/$1");
  if(/^A\/BA\/SR\/(?:[1-8]|3[AB])$/.test(key)) return key.replace("/SR/","/SH/");
  if(/^[CI]\/2ND\/F&B\/[1-7]$/.test(key)) return key.replace("/F&B/","/SH/");
  return key;
}
// Parents confirmed as A/B pairs in the 15-11 engineering reference and
// existing SVG geometry. Do not create arbitrary merged shapes.
const parents = new Set([
  "A/GR/SR/25","A/GR/SR/26","A/GR/SR/27","A/GR/SR/28","A/GR/SH/05","A/GR/SH/17",
  "C/GR/SH/11","C/GR/SH/16","I/GR/SH/01","I/GR/SH/03","I/GR/SH/08","I/GR/SH/09","I/GR/SH/18",
  "A/FR/SH/10","C/FR/SH/14","C/FR/SH/16","D/FR/SH/01","D/FR/SH/11","D/FR/SH/12",
  "D/FR/SH/22","E/FR/SH/01","E/FR/SH/13","E/FR/SH/14","E/FR/SH/26","F/FR/SH/01",
  "G/FR/SH/01","G/FR/SH/13","G/FR/SH/14","G/FR/SH/26","H/FR/SH/01","H/FR/SH/11",
  "H/FR/SH/12","H/FR/SH/22","I/FR/SH/01","I/FR/SH/02","I/FR/SH/04"
].map(cairoCodeKey));
const floorByCode:Record<string,string>={BA:"-1",GR:"0",FR:"1","2ND":"2","3RD":"3","4TH":"4","5TH":"5","6TH":"6"};
export function cairoFloorMatches(code:string,sourceFloor:string,floor:string):boolean {
  const f=String(sourceFloor||"").trim().toUpperCase();
  const fromCode=floorByCode[cairoCodeKey(code).split("/")[1]];
  const known:Record<string,string>={BASEMENT:"-1",GROUND:"0",FIRST:"1",SECOND:"2",THIRD:"3",FOURTH:"4",FIFTH:"5",SIXTH:"6",...floorByCode};
  const explicit=/^-?\d+$/.test(f)?String(Number(f)):known[f];
  return (!explicit||explicit===floor)&&(!fromCode||fromCode===floor)&&Boolean(explicit||fromCode);
}
export function matchCairoGeometry<S extends {code:string;d?:string},U extends {code:string;floor:string}>(shapes:S[],inventory:U[],floor:string) {
  const rows=inventory.filter(u=>cairoFloorMatches(u.code,u.floor,floor));
  const liveByKey=new Map<string,U[]>();
  for(const u of rows){const key=cairoCodeKey(u.code);liveByKey.set(key,[...(liveByKey.get(key)||[]),u]);}
  const shapesByKey=new Map<string,S[]>();
  for(const s of shapes.filter(s=>!!s.d)){const key=cairoCodeKey(s.code);shapesByKey.set(key,[...(shapesByKey.get(key)||[]),s]);}
  const assignments=new Map<S,U>();
  for(const [key,ss] of shapesByKey){
    const live=liveByKey.get(key)||[];
    if(ss.length===1&&live.length===1) assignments.set(ss[0],live[0]);
  }
  for(const key of parents){
    const live=liveByKey.get(key)||[], a=shapesByKey.get(key+"A")||[], b=shapesByKey.get(key+"B")||[];
    // Both boundaries must exist; if either child has a live listing or the
    // parent itself exists in the drawing, do not overlap listings.
    if(live.length!==1||shapesByKey.has(key)||a.length!==1||b.length!==1||
       liveByKey.has(key+"A")||liveByKey.has(key+"B"))continue;
    assignments.set(a[0],live[0]); assignments.set(b[0],live[0]);
  }
  const matched=new Set(assignments.values());
  return {assignments,unmatched:rows.filter(u=>!matched.has(u))};
}
