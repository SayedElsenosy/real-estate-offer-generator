import {PDFDocument,StandardFonts,rgb,type PDFFont,type PDFPage,pushGraphicsState,popGraphicsState,rectangle,clip,endPath} from "pdf-lib";
import Decimal from "decimal.js";
import {drawArabicText} from "arabic-bidi-shaper/pdf-lib";
import type {Props} from "@/lib/workers-pdf";
import {formatOfferMoney} from "@/lib/offer-money";
const W=960,H=540,teal=rgb(.13,.55,.58),navy=rgb(.19,.24,.30),cream=rgb(.99,.95,.76),white=rgb(1,1,1),black=rgb(.12,.13,.15),border=rgb(.5,.53,.56);
const bytes=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const latin=(s:unknown)=>String(s??"").replace(/[^\x20-\x7E]/g," ").trim()||"-";
const money=(s:string)=>formatOfferMoney(s);
type Fonts={latin:PDFFont;latinBold:PDFFont;arabic?:PDFFont;arabicBold?:PDFFont};
async function original(pdf:PDFDocument,base64:string,count:number){
 const src=await PDFDocument.load(bytes(base64));if(src.getPageCount()!==count)throw Error("Unexpected Kawn reference page count");
 for(const p of await pdf.copyPages(src,src.getPageIndices()))pdf.addPage(p);
}
function text(page:PDFPage,value:string,x:number,y:number,width:number,size:number,font:PDFFont,color=black){
 const s=latin(value),actual=Math.min(size,(width-14)/Math.max(1,font.widthOfTextAtSize(s,1)));
 page.drawText(s,{x:x+(width-font.widthOfTextAtSize(s,actual))/2,y,size:actual,font,color});
}
function label(page:PDFPage,en:string,ar:string,x:number,y:number,w:number,size:number,f:Fonts,color=black){
 if(f.arabicBold){drawArabicText(page,ar,{x:x+w-13,y,font:f.arabicBold,size,color,align:"right"});}
 else text(page,en,x,y,w,size,f.latinBold,color);
}
function cell(page:PDFPage,x:number,y:number,w:number,h:number,color=white){
 page.drawRectangle({x,y,width:w,height:h,color,borderColor:border,borderWidth:.7});
}
function header(page:PDFPage,f:Fonts,unit:string,subtitle:string,ar:string){
 cell(page,0,H-64,W,64,teal);text(page,"KAWN BUSINESS COMPLEX",24,H-40,560,24,f.latinBold,white);
 label(page,subtitle,ar,590,H-25,340,15,f,white);text(page,unit,590,H-46,340,13,f.latinBold,white);
}
async function locationPage(pdf:PDFDocument,props:Props,f:Fonts,zoom:boolean){
 const page=pdf.addPage([W,H]),plan=props.kawnLocation;
 header(page,f,props.unit.code,zoom?"UNIT DETAIL":"FLOOR LOCATION",zoom?"تفاصيل موقع الوحدة":"موقع الوحدة في الدور");
 const frame={x:35,y:55,w:890,h:400};
 if(plan){
  const m=/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(plan.image);
  const [vx,vy,vw,vh]=plan.viewBox.split(/\s+/).map(Number);
  if(m&&vw>0&&vh>0){
   const img=await pdf.embedJpg(bytes(m[1]));let sx=vx,sy=vy,sw=vw,sh=vh;
   if(zoom&&plan.outline){
    const pts=[...plan.outline.matchAll(/[ML]\s*(-?[\d.]+)[,\s]+(-?[\d.]+)/g)].map(v=>[Number(v[1]),Number(v[2])]);
    if(pts.length>=3){const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);sw=Math.min(vw,Math.max(90,(x1-x0)*5));sh=Math.min(vh,Math.max(65,(y1-y0)*5));sx=Math.max(vx,Math.min(vx+vw-sw,(x0+x1-sw)/2));sy=Math.max(vy,Math.min(vy+vh-sh,(y0+y1-sh)/2));}
   }
   const scale=Math.min(frame.w/sw,frame.h/sh),w=sw*scale,h=sh*scale,x=frame.x+(frame.w-w)/2,y=frame.y+(frame.h-h)/2;
   page.pushOperators(pushGraphicsState(),rectangle(x,y,w,h),clip(),endPath());
   page.drawImage(img,{x:x+(vx-sx)*scale,y:y+h-(vy+vh-sy)*scale,width:vw*scale,height:vh*scale});
   if(plan.outline)page.drawSvgPath(plan.outline,{x:x-sx*scale,y:y+h+sy*scale,scale,color:rgb(.92,.18,.15),opacity:.55,borderColor:rgb(.65,.1,.1),borderWidth:.6});
   page.pushOperators(popGraphicsState());
  }
 }
 label(page,plan?.outline?"Approximate sales location - area from live inventory":"Reference only - exact unit location not confirmed",plan?.outline?"موقع بيعي تقريبي والمساحة من المخزون":"مخطط مرجعي ولم يتم تأكيد موقع الوحدة",20,24,W-40,13,f);
}
function paymentPage(pdf:PDFDocument,props:Props,s:Props["schedules"][number],f:Fonts){
 const p=pdf.addPage([W,H]),x=35,w=890,cols=[165,215,275,235],xs=[x,x+165,x+380,x+655];
 const top=478;
 cell(p,x,top-68,cols[0],34,teal);label(p,"UNIT TYPE","نوع الوحدة",x,top-55,cols[0],14,f,white);
 cell(p,x,top-102,cols[0],34);const type=props.unit.type||"";
 const inferred=type||(/[- /]CL[- /]/i.test(props.unit.code)?"CLINIC":"UNIT");
 if(f.arabicBold&&/[\u0600-\u06ff]/.test(inferred))label(p,inferred,inferred,x,top-90,cols[0],15,f);else text(p,inferred,x,top-90,cols[0],17,f.latinBold);
 cell(p,x+cols[0],top-102,w-cols[0],68,teal);text(p,"KAWN BUSINESS COMPLEX",x+cols[0],top-76,w-cols[0],31,f.latinBold,white);
 const heads=[["UNIT NUMBER","كود الوحدة"],["AREA","المساحة"],["PRICE (EGP)","السعر بالجنيه"],["MAINTENANCE","الصيانة"]];
 const values=[props.unit.code,props.unit.area+" m2",money(s.totalPrice),money(s.maintenance)];
 heads.forEach(([en,ar],i)=>{cell(p,xs[i],top-141,cols[i],39,navy);label(p,en,ar,xs[i],top-127,cols[i],14,f,white);cell(p,xs[i],top-196,cols[i],55);text(p,values[i],xs[i],top-176,cols[i],22,f.latinBold);});
 cell(p,x,top-250,cols[0],54,navy);label(p,"PAYMENT PLAN","نظام السداد",x,top-230,cols[0],15,f,white);
 cell(p,x+cols[0],top-250,w-cols[0],54,cream);text(p,s.name,x+cols[0],top-230,w-cols[0],24,f.latinBold);
 const dp=new Decimal(s.downPayment),total=new Decimal(s.totalPrice),pct=dp.div(total).mul(100).toDecimalPlaces(2).toString();
 const installments=s.rows.filter(r=>r.type==="INSTALLMENT"),regular=installments[0]?.amount||"0",last=installments.at(-1)?.amount||"0";
 const rows=[{en:"D.P. "+pct+"%",ar:"المقدم",value:money(s.downPayment)+" ("+pct+"%)"},{en:s.installmentIntervalMonths===3?"Quarterly installments":"Monthly installments",ar:s.installmentIntervalMonths===3?"القسط ربع السنوي":"القسط الشهري",value:money(regular)}];
 const grouped=s.durationMonths===80&&s.installmentIntervalMonths===1&&pct==="1.25";
 if(grouped)rows.push({en:"Quarterly equivalent (3 monthly payments)",ar:"معادل ثلاثة أقساط شهرية",value:money(new Decimal(total).minus(dp).div(79).mul(3).toFixed(2))});
 rows.forEach((r,i)=>{const y=top-250-52*(i+1);cell(p,x,y,380,52,i===0?teal:navy);label(p,r.en,r.ar,x,y+19,380,15,f,white);cell(p,x+380,y,w-380,52);text(p,r.value,x+380,y+18,w-380,24,f.latinBold);});
 const noteY=grouped?42:91;
 if(f.arabicBold){label(p,"Installments","عدد الأقساط",x+650,noteY,240,12,f);text(p,String(installments.length),x+500,noteY,140,12,f.latinBold);label(p,"Final installment","القسط الأخير",x+245,noteY,250,12,f);text(p,money(last),x,noteY,245,12,f.latinBold);}else text(p,"Installments: "+installments.length+" | Final installment: "+money(last),x,noteY,w,12,f.latinBold);
 if(grouped)label(p,"Quarterly figure is an equivalent, not a separate schedule.","المعادل ربع السنوي للتوضيح وليس جدول سداد مستقل",x,22,w,11,f);
}
export async function createKawnBrandedOffer(pdf:PDFDocument,props:Props,f:Fonts):Promise<Uint8Array>{
 const artwork=props.kawnArtwork;if(!artwork)throw Error("Kawn offer reference assets unavailable");
 await original(pdf,artwork.intro,11);if(artwork.clinic)await original(pdf,artwork.clinic,2);
 await locationPage(pdf,props,f,false);await locationPage(pdf,props,f,true);
 for(const schedule of [...props.schedules].sort((a,b)=>a.durationMonths-b.durationMonths))paymentPage(pdf,props,schedule,f);
 await original(pdf,artwork.end,2);return pdf.save({useObjectStreams:false});
}
