/** Commercial overlays only; never modify the original engineering drawing.
 * Complete A..N sequences only; reject conflicting or ambiguous live codes.
 * Polygon subdivision uses equal geometric area along the longer bounding axis.
 */
type Point=[number,number];
type Base={code:string;d?:string};
type Row={code:string;floor:string};
export type DynamicShape<S>=S & {dynamicPartition?:boolean;dynamicMerge?:boolean};
export const partitionKey=(code:string)=>String(code).normalize("NFKC").trim().toUpperCase().replace(/\s*[-_ ]\s*([A-Z])$/,"$1");
export function partitionParent(code:string):string|null {
 const m=/^(.*\d)[A-Z]$/.exec(partitionKey(code));return m?.[1]||null;
}
const numberPattern="[-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][-+]?\\d+)?";
function polygon(d:string):Point[]|null{
 const tokens=d.match(new RegExp("[MLZmlz]|"+numberPattern,"g"))||[];
 if(d.replace(new RegExp("[MLZmlz]|"+numberPattern+"|[\\s,]","g"),"")||tokens[0]!=="M"||tokens.at(-1)!=="Z")return null;
 const p:Point[]=[];let i=1;
 while(i<tokens.length-1){if(tokens[i]==="L")i++;const x=Number(tokens[i++]),y=Number(tokens[i++]);if(!Number.isFinite(x)||!Number.isFinite(y))return null;p.push([x,y]);}
 if(p.length>3&&p[0][0]===p.at(-1)![0]&&p[0][1]===p.at(-1)![1])p.pop();
 return p.length>=3?p:null;
}
function area(p:Point[]){return Math.abs(p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-b[0]*a[1]},0))/2}
function clip(p:Point[],axis:0|1,cut:number,low:boolean):Point[]{
 const out:Point[]=[];for(let i=0;i<p.length;i++){const a=p[(i+p.length-1)%p.length],b=p[i],inside=(v:Point)=>low?v[axis]<=cut:v[axis]>=cut;const ai=inside(a),bi=inside(b);
 if(ai!==bi){const k=(cut-a[axis])/(b[axis]-a[axis]);out.push([a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])]);}if(bi)out.push(b);}
 return out;
}
export function equalPolygonParts(d:string,n:number):string[]|null{
 const p=polygon(d);if(!p||n<2||n>12||area(p)<=0)return null;
 const ranges=[0,1].map(a=>[Math.min(...p.map(v=>v[a])),Math.max(...p.map(v=>v[a]))]);
 const first:0|1=ranges[0][1]-ranges[0][0]>=ranges[1][1]-ranges[1][0]?0:1;
 for(const axis of [first,1-first] as (0|1)[]){
  const [min,max]=ranges[axis],total=area(p),cuts:number[]=[];
  for(let i=1;i<n;i++){let l=min,h=max;for(let k=0;k<40;k++){const m=(l+h)/2;if(area(clip(p,axis,m,true))<total*i/n)l=m;else h=m;}cuts.push((l+h)/2);}
  // A cut through more than two boundary edges can yield disconnected
  // pieces; refuse rather than bridge across empty space.
  if(cuts.some(c=>p.reduce((count,a,i)=>count+Number((a[axis]<c)!==(p[(i+1)%p.length][axis]<c)),0)!==2))continue;
  const pieces=Array.from({length:n},(_,i)=>{let q=p;if(i)q=clip(q,axis,cuts[i-1],false);if(i<n-1)q=clip(q,axis,cuts[i],true);return q;});
  if(pieces.some(q=>q.length<3||Math.abs(area(q)-total/n)>total*.0001))continue;
  return pieces.map(q=>q.map((v,i)=>(i?"L":"M")+v.map(x=>Number(x.toFixed(6))).join(",")).join("")+"Z");
 }
 return null;
}
export function dynamicUnitShapes<S extends Base,U extends Row>(shapes:S[],floorRows:U[],key:(s:string)=>string=partitionKey):DynamicShape<S>[]{
 const live=new Map<string,U[]>(), originals=new Map<string,S[]>();
 for(const r of floorRows){const k=key(r.code);live.set(k,[...(live.get(k)||[]),r]);}
 for(const s of shapes){const k=key(s.code);originals.set(k,[...(originals.get(k)||[]),s]);}
 const children=(parent:string,keys:Iterable<string>)=>[...keys].filter(k=>k.length===parent.length+1&&k.startsWith(parent)&&/[A-Z]$/.test(k)).sort();
 const complete=(ks:string[],p:string)=>ks.length>=2&&ks.length<=12&&ks.every((k,i)=>k===p+String.fromCharCode(65+i));
 const replaced=new Map<S,DynamicShape<S>[]>(),removed=new Set<S>();
 for(const s of shapes){const k=key(s.code);if(!s.d||originals.get(k)?.length!==1||live.has(k)||! /\d$/.test(k))continue;
  const ks=children(k,live.keys());if(!complete(ks,k)||children(k,originals.keys()).length||ks.some(c=>live.get(c)?.length!==1))continue;
  const paths=equalPolygonParts(s.d,ks.length);if(!paths)continue;
  replaced.set(s,ks.map((c,i)=>({...s,code:live.get(c)![0].code,d:paths[i],dynamicPartition:true})));
 }
 for(const [k,rows] of live){if(rows.length!==1||originals.has(k)||! /\d$/.test(k)||children(k,live.keys()).length)continue;
  const ks=children(k,originals.keys());if(!complete(ks,k)||ks.some(c=>originals.get(c)?.length!==1))continue;
  const parts=ks.map(c=>originals.get(c)![0]);if(parts.some(s=>!s.d||removed.has(s)||replaced.has(s)))continue;
  replaced.set(parts[0],[{...parts[0],code:rows[0].code,d:parts.map(s=>s.d).join(" "),dynamicMerge:true}]);parts.slice(1).forEach(s=>removed.add(s));
 }
 return shapes.flatMap(s=>removed.has(s)?[]:replaced.get(s)||[s]);
}
