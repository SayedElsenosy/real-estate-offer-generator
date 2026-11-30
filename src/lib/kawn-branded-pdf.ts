import {PDFDocument,StandardFonts,rgb,type PDFFont,type PDFPage,pushGraphicsState,popGraphicsState,rectangle,clip,endPath} from "pdf-lib";
import Decimal from "decimal.js";
import {drawArabicText} from "arabic-bidi-shaper/pdf-lib";
import type {Props} from "@/lib/workers-pdf";
import {formatOfferMoney} from "@/lib/offer-money";
const W=960,H=540,navy=rgb(.075,.105,.14),gold=rgb(.76,.55,.29),cream=rgb(.985,.977,.958),white=rgb(1,1,1),black=rgb(.12,.13,.15),border=rgb(.87,.85,.81),muted=rgb(.41,.43,.45);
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
function left(page:PDFPage,value:string,x:number,y:number,size:number,font:PDFFont,color=black,max=860){
 const s=latin(value),actual=Math.min(size,max/Math.max(1,font.widthOfTextAtSize(s,1)));page.drawText(s,{x,y,size:actual,font,color});
}
function header(page:PDFPage,f:Fonts,unit:string,subtitle:string,ar:string){
 page.drawRectangle({x:0,y:0,width:W,height:H,color:cream});
 page.drawRectangle({x:0,y:H-84,width:W,height:84,color:navy});
 page.drawRectangle({x:0,y:H-86,width:W,height:2,color:gold});
 left(page,"KAWN",36,H-41,29,f.latinBold,white);
 left(page,"E L A F   D E V E L O P M E N T S",37,H-60,9,f.latin,gold);
 label(page,subtitle,ar,470,H-35,454,21,f,white);
 text(page,unit,470,H-60,454,12,f.latinBold,gold);
}
function metric(p:PDFPage,f:Fonts,x:number,y:number,w:number,h:number,en:string,ar:string,value:string,dark=false){
 cell(p,x,y,w,h,dark?navy:white);
 p.drawRectangle({x:x+12,y:y+h-9,width:35,height:2,color:gold});
 label(p,en,ar,x+4,y+h-29,w-8,12,f,dark?white:muted);
 text(p,value,x,y+17,w,24,f.latinBold,dark?white:black);
}
async function locationPage(pdf:PDFDocument,props:Props,f:Fonts,zoom:boolean){
 const page=pdf.addPage([W,H]),plan=props.kawnLocation;
 header(page,f,props.unit.code,zoom?"UNIT DETAIL":"FLOOR LOCATION",zoom?"تفاصيل موقع الوحدة":"موقع الوحدة في الدور");
 const frame={x:35,y:83,w:890,h:315};
 cell(page,frame.x,frame.y,frame.w,frame.h);
 const unit=props.unit;
 left(page,"UNIT "+unit.code,36,424,16,f.latinBold,black,420);
 text(page,unit.area+" m2  |  "+unit.floor,480,424,444,14,f.latinBold,muted);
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
 label(page,plan?.outline?"Approximate sales location - area from live inventory":"Reference only - exact unit location not confirmed",plan?.outline?"موقع بيعي تقريبي والمساحة من المخزون":"مخطط مرجعي ولم يتم تأكيد موقع الوحدة",20,30,W-40,12,f,muted);
}
function paymentPage(pdf:PDFDocument,props:Props,s:Props["schedules"][number],f:Fonts){
 const p=pdf.addPage([W,H]),x=35,w=890,gap=12,cw=(w-3*gap)/4;
 header(p,f,props.unit.code,"FINANCIAL PLAN","الخطة المالية");
 const total=new Decimal(s.totalPrice),dp=new Decimal(s.downPayment),pct=dp.div(total).mul(100).toDecimalPlaces(2).toString();
 const installments=s.rows.filter(r=>r.type==="INSTALLMENT"),regular=installments[0]?.amount||"0",last=installments.at(-1)?.amount||"0";
 const grouped=s.durationMonths===80&&s.installmentIntervalMonths===1&&pct==="1.25";
 const type=props.unit.type||(/[- /]CL[- /]/i.test(props.unit.code)?"CLINIC":"UNIT");
 const typeText=f.arabicBold&&/[\u0600-\u06ff]/.test(type)?"":latin(type).toUpperCase();
 if(typeText)left(p,typeText+"  /  "+props.unit.floor,35,425,13,f.latinBold,muted);
 else label(p,"Unit type",type,35,425,270,13,f,muted);
 text(p,s.name,340,422,585,23,f.latinBold,black);
 metric(p,f,x,327,cw,77,"UNIT CODE","كود الوحدة",props.unit.code);
 metric(p,f,x+cw+gap,327,cw,77,"AREA / M2","المساحة بالمتر",props.unit.area);
 metric(p,f,x+2*(cw+gap),327,cw,77,"TOTAL PRICE / EGP","إجمالي السعر",money(s.totalPrice),true);
 metric(p,f,x+3*(cw+gap),327,cw,77,"MAINTENANCE / EGP","وديعة الصيانة",money(s.maintenance));
 const half=(w-gap)/2;
 metric(p,f,x,230,half,82,"DOWN PAYMENT / EGP","المقدم",money(s.downPayment)+"  ("+pct+"%)",true);
 metric(p,f,x+half+gap,230,half,82,s.installmentIntervalMonths===3?"QUARTERLY INSTALLMENT / EGP":"MONTHLY INSTALLMENT / EGP",s.installmentIntervalMonths===3?"القسط ربع السنوي":"القسط الشهري",money(regular));
 metric(p,f,x,134,cw,80,"TERM / MONTHS","مدة السداد بالشهور",String(s.durationMonths));
 metric(p,f,x+cw+gap,134,cw,80,"FUTURE INSTALLMENTS","عدد الأقساط المتبقية",String(installments.length));
 metric(p,f,x+2*(cw+gap),134,cw,80,"LAST INSTALLMENT","القسط الأخير",money(last));
 metric(p,f,x+3*(cw+gap),134,cw,80,"TOTAL WITH MAINTENANCE","الإجمالي شامل الصيانة",money(s.totalIncludingMaintenance));
 if(grouped){
   label(p,"Quarterly equivalent (3 monthly payments)","معادل ثلاثة أقساط شهرية",x,92,470,13,f);
   text(p,money(new Decimal(regular).mul(3).toFixed(2))+" EGP",x+480,90,410,19,f.latinBold,black);
 }
 p.drawLine({start:{x,y:57},end:{x:W-x,y:57},thickness:.7,color:border});
 label(p,"Subject to live availability and contract terms","عرض استرشادي يخضع لتوافر الوحدة وشروط التعاقد",x,32,w,12,f,muted);
}
export async function createKawnBrandedOffer(pdf:PDFDocument,props:Props,f:Fonts):Promise<Uint8Array>{
 const artwork=props.kawnArtwork;if(!artwork)throw Error("Kawn offer reference assets unavailable");
 await original(pdf,artwork.intro,11);await original(pdf,artwork.clinic,2);
 await locationPage(pdf,props,f,false);await locationPage(pdf,props,f,true);
 for(const schedule of [...props.schedules].sort((a,b)=>a.durationMonths-b.durationMonths))paymentPage(pdf,props,schedule,f);
 await original(pdf,artwork.end,2);return pdf.save({useObjectStreams:false});
}
