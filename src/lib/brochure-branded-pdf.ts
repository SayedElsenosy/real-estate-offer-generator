import {PDFDocument,rgb,pushGraphicsState,popGraphicsState,rectangle,clip,endPath,type PDFFont,type PDFPage,type RGB} from "pdf-lib";
import {drawArabicText} from "arabic-bidi-shaper/pdf-lib";
import {formatOfferMoney} from "@/lib/offer-money";
import {drawOriginalVidaImage} from "@/lib/vida-pdf-image";
import {drawAqmarMaster} from "@/lib/aqmar-pdf-image";
import type {Props} from "@/lib/workers-pdf";

export type BrochureArtwork={project:"nasa"|"aqmar";intro:string;end:string;introPages:number;endPages:number};
type Fonts={latin:PDFFont;latinBold:PDFFont;arabic?:PDFFont;arabicBold?:PDFFont};
const W=960,H=540,paper=rgb(.978,.974,.961),white=rgb(1,1,1),ink=rgb(.11,.15,.18),muted=rgb(.38,.43,.44),line=rgb(.86,.87,.84);
const brands={
 nasa:{name:"NASA",dark:rgb(.085,.125,.18),accent:rgb(.69,.62,.91),pale:rgb(.93,.91,.98)},
 aqmar:{name:"AQMAR",dark:rgb(.15,.17,.19),accent:rgb(.53,.72,.68),pale:rgb(.91,.94,.92)}
};
type Brand=typeof brands.nasa;
function text(p:PDFPage,v:unknown,b:{x:number;y:number;w:number},font:PDFFont,size:number,color=ink,right=false){
 const s=String(v??"-").replace(/[^\x20-\x7e]/g," ").trim()||"-",scale=Math.min(size,b.w/Math.max(1,font.widthOfTextAtSize(s,1)));
 p.drawText(s,{x:right?b.x+b.w-font.widthOfTextAtSize(s,scale):b.x,y:b.y,font,size:scale,color});
}
function label(p:PDFPage,f:Fonts,en:string,ar:string,x:number,y:number,w:number,size=12,color=ink,bold=false){
 if(f.arabic){ const font=bold?f.arabicBold||f.arabic:f.arabic; return drawArabicText(p,ar,{x:x+w,y,font,size,color,align:"right"}); }
 text(p,en,{x,y,w},bold?f.latinBold:f.latin,size,color);
}
function box(p:PDFPage,x:number,y:number,width:number,height:number,color:RGB=white){
 p.drawRectangle({x,y,width,height,color,borderColor:line,borderWidth:.5});
}
function shell(pdf:PDFDocument,props:Props,f:Fonts,b:Brand,en:string,ar:string){
 const p=pdf.addPage([W,H]);
 p.drawRectangle({x:0,y:0,width:W,height:H,color:paper});
 p.drawRectangle({x:0,y:467,width:W,height:73,color:b.dark});
 p.drawRectangle({x:0,y:465,width:W,height:2,color:b.accent});
 text(p,b.name,{x:30,y:500,w:190},f.latinBold,28,white);
 text(p,"P R O P E R T Y   O F F E R",{x:32,y:482,w:190},f.latin,8,b.accent);
 label(p,f,en,ar,220,503,710,22,white,true);
 text(p,props.unit.code,{x:220,y:481,w:710},f.latinBold,11,white,!!f.arabic);
 return p;
}
function foot(p:PDFPage,f:Fonts,en:string,ar:string){
 p.drawLine({start:{x:30,y:40},end:{x:930,y:40},color:line,thickness:.7});
 label(p,f,en,ar,30,23,900,10,muted);
}
async function sourcePages(pdf:PDFDocument,data:string,count:number){
 if(!Number.isInteger(count)||count<1||count>12)throw Error("Invalid brochure page count");
 const source=await PDFDocument.load(Uint8Array.from(atob(data),x=>x.charCodeAt(0)));
 if(source.getPageCount()!==count)throw Error("Unexpected original brochure page count");
 for(const p of await pdf.copyPages(source,source.getPageIndices()))pdf.addPage(p);
}
async function mapPage(pdf:PDFDocument,props:Props,f:Fonts,b:Brand,master=false,zoom=false){
 const p=shell(pdf,props,f,b,master?"BUILDING LOCATION":zoom?"UNIT DETAIL":"UNIT LOCATION",master?"موقع المبنى بالمشروع":zoom?"تكبير موقع الوحدة":"موقع الوحدة على المخطط");
 const x=30,y=55,w=655,h=389;
 box(p,x,y,w,h);box(p,703,y,227,h);
 const d=props.aqmarDrawing,n=props.nasaLocation;
 const frame={x:x+10,y:y+10,width:w-20,height:h-20};
 let note=["No verified unit drawing is available.","المخطط المؤكد للوحدة غير متاح."];
 if(master&&d?.masterImage){
  await drawAqmarMaster(pdf,p,d.masterImage,d.building,frame);
  note=["The marker indicates the building, not the unit.","العلامة بتوضح المبنى فقط مش مكان الوحدة."];
 }else if(!master && d?.planImage){
  await drawOriginalVidaImage(pdf,p,d.planImage,frame);
  note=["Original brochure unit-type plan; mirrored units may share the drawing.","نموذج الوحدة من البروشور وقد يشمل وحدات متماثلة."];
 }else if(!master && d?.floorImage){
  await drawOriginalVidaImage(pdf,p,d.floorImage,frame);
  note=["Floor reference only; exact unit position not verified.","مرجع للدور فقط؛ مكان الوحدة مش مؤكد."];
 }else if(!master&&n){
  const m=/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(n.image);
  if(!m)throw Error("Invalid NASA original plan");
  const img=await pdf.embedJpg(Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0)));
  const mapW=792,mapH=mapW*img.height/img.width;
  let cropX=0,cropY=0,cropW=mapW,cropH=mapH;
  if(zoom){
   const coords=[...n.outline.matchAll(/[ML]\s*(-?[\d.]+)[,\s]+(-?[\d.]+)/gi)].map(m=>[Number(m[1]),Number(m[2])]);
   if(coords.length>=3&&coords.every(p=>p.every(Number.isFinite))){
    const xs=coords.map(v=>v[0]),ys=coords.map(v=>v[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    cropW=Math.min(mapW,Math.max(148,(x1-x0)*4));cropH=Math.min(mapH,Math.max(88,(y1-y0)*4));
    cropX=Math.max(0,Math.min(mapW-cropW,(x0+x1-cropW)/2));cropY=Math.max(0,Math.min(mapH-cropH,(y0+y1-cropH)/2));
   }
  }
  const scale=Math.min(frame.width/cropW,frame.height/cropH),cw=cropW*scale,ch=cropH*scale;
  const left=frame.x+(frame.width-cw)/2,bottom=frame.y+(frame.height-ch)/2;
  const x0=left-cropX*scale,y0=bottom+ch+cropY*scale;
  p.pushOperators(pushGraphicsState(),rectangle(left,bottom,cw,ch),clip(),endPath());
  p.drawImage(img,{x:x0,y:y0-mapH*scale,width:mapW*scale,height:mapH*scale});
  p.drawSvgPath(n.outline,{x:x0,y:y0,scale,color:b.accent,opacity:.52,borderColor:b.dark,borderWidth:zoom?.7:1.1});
  p.pushOperators(popGraphicsState());
  note=["Approximate sales outline; not a surveyed boundary.","حدود بيعية تقريبية وليست قياسات هندسية."];
 }else{
  label(p,f,note[0],note[1],x+42,240,w-84,16,muted,true);
 }
 const data=[["Unit code","كود الوحدة",props.unit.code],["Floor","الدور",props.unit.floor],
  ["Area (m2)","المساحة بالمتر",props.unit.area],["Offer date","تاريخ العرض",props.issuedAt]];
 if(d)data.splice(2,0,["Building","المبنى",String(d.building)+(d.wing||"")]);
 data.forEach(([en,ar,value],i)=>{const yy=407-i*60;
  label(p,f,en,ar,719,yy,195,11,muted);
  text(p,value,{x:719,y:yy-25,w:195},f.latinBold,18,ink,!!f.arabic);
  p.drawLine({start:{x:719,y:yy-35},end:{x:914,y:yy-35},color:line,thickness:.6});
 });
 foot(p,f,note[0],note[1]);
}
const money=(v:string)=>formatOfferMoney(v);
function paymentPages(pdf:PDFDocument,props:Props,f:Fonts,b:Brand){
 for(const [planIndex,s] of props.schedules.entries()){
  const batch=17,pgs=Math.max(1,Math.ceil(s.rows.length/batch));
  for(let page=0;page<pgs;page++){
   const p=shell(pdf,props,f,b,"PAYMENT PLAN","خطة السداد");
   text(p,s.name,{x:30,y:443,w:710},f.latinBold,15,ink);
   text(p,(planIndex+1)+" / "+props.schedules.length+"   |   "+(page+1)+" / "+pgs,{x:750,y:443,w:180},f.latinBold,10,muted,true);
   const totals=[["Contract price (EGP)","سعر الوحدة",money(s.totalPrice)],["Down payment (EGP)","المقدم",money(s.downPayment)],
    ["Maintenance (EGP)","وديعة الصيانة",money(s.maintenance)],["Total with maintenance (EGP)","الإجمالي شامل الصيانة",money(s.totalIncludingMaintenance)]];
   totals.forEach(([en,ar,val],i)=>{const x=30+i*227;
    box(p,x,386,219,48,i===0?b.dark:white);
    label(p,f,en,ar,x+9,416,201,10,i===0?white:muted);
    text(p,val,{x:x+9,y:395,w:201},f.latinBold,16,i===0?white:ink,!!f.arabic);
   });
   text(p,s.durationMonths+" months  |  every "+s.installmentIntervalMonths+" month(s)",{x:30,y:368,w:400},f.latinBold,10,muted);
   if(s.deliveryDate)text(p,"Delivery: "+s.deliveryDate,{x:526,y:368,w:402},f.latin,10,muted,true);
   box(p,30,341,900,21,b.dark);
   const cols=[[46,69,"No.","رقم"],[135,360,"Payment","الدفعة"],[515,164,"Due date","تاريخ الاستحقاق"],[700,213,"Amount (EGP)","المبلغ بالجنيه"]] as const;
   cols.forEach(([x,w,en,ar])=>label(p,f,en,ar,x,348,w,10,white,true));
   s.rows.slice(page*batch,(page+1)*batch).forEach((r,i)=>{
    const yy=323-i*16, special=r.type!=="INSTALLMENT";
    box(p,30,yy-4,900,16,special?b.pale:i%2?paper:white);
    const [en,ar]=r.type==="DOWN_PAYMENT"?["Down payment","المقدم"]:r.type==="SECOND_DOWN_PAYMENT"?["Second payment","الدفعة الثانية"]:r.type==="MAINTENANCE"?["Maintenance","الصيانة"]:["Installment","قسط"];
    text(p,r.number??"-",{x:46,y:yy,w:69},f.latin,9,muted,!!f.arabic);
    label(p,f,en,ar,135,yy,360,10,ink,special);
    text(p,r.due||"-",{x:515,y:yy,w:164},f.latin,9,ink,!!f.arabic);
    text(p,money(r.amount),{x:700,y:yy,w:213},f.latinBold,10,ink,!!f.arabic);
   });
   foot(p,f,"Subject to live availability and contract terms.","عرض استرشادي يخضع لتوافر الوحدة وشروط التعاقد.");
  }
 }
}
export async function createBrochureBrandedOffer(pdf:PDFDocument,props:Props,f:Fonts){
 const artwork=props.brochureArtwork;
 if(!artwork||!brands[artwork.project])throw Error("Original brochure artwork unavailable");
 const brand=brands[artwork.project];
 await sourcePages(pdf,artwork.intro,artwork.introPages);
 if(artwork.project==="aqmar"&&props.aqmarDrawing?.masterImage)await mapPage(pdf,props,f,brand,true);
 await mapPage(pdf,props,f,brand);
 if(artwork.project==="nasa"&&props.nasaLocation?.outline)await mapPage(pdf,props,f,brand,false,true);
 paymentPages(pdf,props,f,brand);
 await sourcePages(pdf,artwork.end,artwork.endPages);
 return pdf.save({useObjectStreams:false});
}
