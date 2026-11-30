import {PDFDocument,rgb,type PDFFont,type PDFPage} from "pdf-lib";
import {drawArabicText} from "arabic-bidi-shaper/pdf-lib";
import Decimal from "decimal.js";
import type {Props} from "@/lib/workers-pdf";
import {formatOfferMoney} from "@/lib/offer-money";
import {drawOriginalVidaImage,drawOriginalVidaSiteWithMarker} from "@/lib/vida-pdf-image";
const W=960,H=540,olive=rgb(.30,.36,.25),dark=rgb(.17,.23,.16),cream=rgb(.976,.969,.93),white=rgb(1,1,1),ink=rgb(.17,.20,.15),muted=rgb(.40,.43,.37),line=rgb(.85,.86,.80),gold=rgb(.65,.55,.35);
type Fonts={latin:PDFFont;latinBold:PDFFont;arabic?:PDFFont;arabicBold?:PDFFont};
const safe=(v:unknown)=>String(v??"").replace(/[^\x20-\x7e]/g," ").trim()||"-";
const money=(v:string)=>formatOfferMoney(v);
function txt(p:PDFPage,v:unknown,x:number,y:number,w:number,f:PDFFont,size=12,color=ink,right=false){
 const s=safe(v),n=Math.min(size,w/Math.max(1,f.widthOfTextAtSize(s,1)));p.drawText(s,{x:right?x+w-f.widthOfTextAtSize(s,n):x,y,font:f,size:n,color});
}
function label(p:PDFPage,en:string,ar:string,x:number,y:number,w:number,f:Fonts,size=11,color=ink,bold=false){
 if(f.arabic){drawArabicText(p,ar,{x:x+w,y,font:bold?f.arabicBold||f.arabic:f.arabic,size,color,align:"right"});}
 else txt(p,en,x,y,w,bold?f.latinBold:f.latin,size,color);
}
function box(p:PDFPage,x:number,y:number,w:number,h:number,color=white){p.drawRectangle({x,y,width:w,height:h,color,borderColor:line,borderWidth:.6});}
function shell(pdf:PDFDocument,props:Props,f:Fonts,en:string,ar:string){
 const p=pdf.addPage([W,H]);p.drawRectangle({x:0,y:0,width:W,height:H,color:cream});
 p.drawRectangle({x:0,y:474,width:W,height:66,color:dark});p.drawRectangle({x:0,y:472,width:W,height:2,color:gold});
 txt(p,"Vida",28,504,200,f.latinBold,27,white);txt(p,"R E S I D E N C E",30,487,200,f.latin,8,white);
 label(p,en,ar,280,506,650,f,22,white,true);txt(p,props.unit.code,280,485,650,f.latinBold,11,white,!!f.arabic);
 return p;
}
async function original(pdf:PDFDocument,base64:string,count:number){
 const src=await PDFDocument.load(Uint8Array.from(atob(base64),c=>c.charCodeAt(0)));
 if(src.getPageCount()!==count)throw Error("Unexpected Vida reference page count");
 for(const p of await pdf.copyPages(src,src.getPageIndices()))pdf.addPage(p);
}
async function mapPage(pdf:PDFDocument,props:Props,f:Fonts,master:boolean){
 const p=shell(pdf,props,f,master?"YOUR BUILDING":"YOUR HOME",master?"موقع المبنى داخل المشروع":"المخطط المعماري للوحدة"),d=props.vidaDrawing;
 const frame={x:26,y:49,width:650,height:397};box(p,frame.x,frame.y,frame.width,frame.height);
 if(d?.status==="matched"){
  if(master&&d.masterImage)await drawOriginalVidaSiteWithMarker(pdf,p,d.masterImage,d.building,{x:32,y:55,width:638,height:385});
  else if(!master&&d.planImage)await drawOriginalVidaImage(pdf,p,d.planImage,{x:32,y:55,width:638,height:385});
 }
 if(d?.status!=="matched"||(master?!d.masterImage:!d.planImage))label(p,"Verified original drawing unavailable","الرسم الأصلي المؤكد غير متوفر",50,235,600,f,18,muted,true);
 const x=695,w=239;box(p,x,49,w,397);
 const data=[["Unit code","كود الوحدة",props.unit.code],["Floor","الدور",props.unit.floor],["Building","المبنى",d?String(d.building)+(d.wing||""):"-"],["Area (m2)","المساحة بالمتر",props.unit.area],["Garden / outdoor (m2)","الحديقة أو المساحة الخارجية",props.vidaDetails?.outdoorArea??"-"],["List price (EGP)","سعر الوحدة",money(props.unit.price)]];
 data.forEach(([en,ar,v],i)=>{const y=420-i*55;label(p,en,ar,x+13,y,w-26,f,10,muted);txt(p,v,x+13,y-24,w-26,f.latinBold,16,ink,!!f.arabic);});
 if(!master&&d?.status==="matched"&&d.locatorImage)await drawOriginalVidaImage(pdf,p,d.locatorImage,{x:x+10,y:58,width:w-20,height:49});
 label(p,master?"Building marker is indicative.":"Original brochure drawing; live inventory determines the quoted area.",master?"تحديد المبنى استرشادي":"الرسم من البروشور والمساحة المعتمدة من المخزون",26,22,908,f,10,muted);
}
function financialPage(pdf:PDFDocument,props:Props,f:Fonts,plans:Props["schedules"]){
 const p=shell(pdf,props,f,"PAYMENT OPTIONS","أنظمة السداد");
 const values=[["UNIT","الوحدة",props.unit.code],["AREA / M2","المساحة",props.unit.area],["GARDEN / OUTDOOR","المساحة الخارجية",props.vidaDetails?.outdoorArea??"-"],["LIST PRICE / EGP","السعر قبل الخصم",money(props.unit.price)],["OFFER DATE","تاريخ العرض",props.issuedAt]];
 const gap=7,cw=(908-gap*4)/5;
 values.forEach(([en,ar,v],i)=>{const x=26+i*(cw+gap);box(p,x,418,cw,45);label(p,en,ar,x+8,448,cw-16,f,9,muted);txt(p,v,x+8,429,cw-16,f.latinBold,13,ink,!!f.arabic);});
 const gap2=14,pw=(908-gap2*(plans.length-1))/plans.length;
 plans.forEach((s,index)=>{
  const x=26+index*(pw+gap2),discount=Number(s.discountPct),pct=new Decimal(s.downPayment).div(s.totalPrice).mul(100).toDecimalPlaces(2).toString();
  box(p,x,365,pw,46,olive);
  txt(p,(s.durationMonths/12)+" YEARS  |  "+pct+"% DOWN"+(discount?"  |  "+discount+"% OFF":""),x+10,394,pw-20,f.latinBold,13,white);
  txt(p,money(s.totalPrice)+" EGP",x+10,374,pw-20,f.latinBold,16,white,!!f.arabic);
  const rows=s.rows,step=Math.min(9.15,310/Math.max(1,rows.length)),y0=342;
  const positions=[x+8,x+pw*.27,x+pw*.54,x+pw*.72],widths=[pw*.26-10,pw*.25-5,pw*.18-5,pw*.28-9];
  box(p,x,349,pw,15,dark);
  [["Payment","الدفعة"],["Due date","التاريخ"],["%","النسبة"],["EGP","الجنيه"]].forEach(([en,ar],i)=>label(p,en,ar,positions[i],353,widths[i],f,8,white,true));
  rows.forEach((r,i)=>{
   const y=y0-i*step,maint=r.type==="MAINTENANCE",special=r.type==="DOWN_PAYMENT"||maint||(r.type==="INSTALLMENT"&&new Decimal(r.amount).div(s.totalPrice).mul(100).minus(5).abs().lt(.01));
   box(p,x,y-2,pw,step,special?rgb(.91,.93,.87):i%2?cream:white);
   const type=r.type==="DOWN_PAYMENT"?"DOWN":maint?"MAINT.":String(r.number==null?"-":r.number-1);
   const ar=r.type==="DOWN_PAYMENT"?"المقدم":maint?"الصيانة":"قسط";
   if(f.arabic&&(maint||r.type==="DOWN_PAYMENT"))label(p,type,ar,positions[0],y,widths[0],f,7.4,ink,true);
   else txt(p,type,positions[0],y,widths[0],f.latinBold,7.7,ink);
   txt(p,r.due||"-",positions[1],y,widths[1],f.latin,7.7,ink);
   txt(p,new Decimal(r.amount).div(maint?s.originalPrice:s.totalPrice).mul(100).toDecimalPlaces(2).toFixed(2)+"%",positions[2],y,widths[2],f.latin,7.7,ink);
   txt(p,money(r.amount),positions[3],y,widths[3],f.latinBold,8,ink,true);
  });
  txt(p,"TOTAL + MAINT.  "+money(s.totalIncludingMaintenance)+" EGP",x+7,20,pw-14,f.latinBold,11,ink,true);
 });
}
export async function createVidaBrandedOffer(pdf:PDFDocument,props:Props,f:Fonts):Promise<Uint8Array>{
 const artwork=props.vidaArtwork;if(!artwork)throw Error("Vida original offer artwork unavailable");
 await original(pdf,artwork.intro,9);
 await mapPage(pdf,props,f,true);await mapPage(pdf,props,f,false);
 const plans=[...props.schedules].sort((a,b)=>b.durationMonths-a.durationMonths);
 for(let i=0;i<plans.length;i+=2)financialPage(pdf,props,f,plans.slice(i,i+2));
 await original(pdf,artwork.end,1);return pdf.save({useObjectStreams:false});
}
