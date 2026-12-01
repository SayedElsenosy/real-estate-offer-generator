import type {BudgetMatch} from "./budget-search.ts";
export const salesMatchKey=(r:BudgetMatch)=>JSON.stringify([r.projectId,r.code,r.floor,r.planId]);
export function salesOfferHref(r:BudgetMatch){return "/studio?"+new URLSearchParams({projectId:r.projectId,unitCode:r.code,unitFloor:r.floor,planId:r.planId});}
export function salesWhatsAppText(r:BudgetMatch,ar:boolean){
 const t=(en:string,a:string)=>ar?a:en;
 const money=(v:string|number)=>new Intl.NumberFormat(ar?"ar-EG":"en-EG",{maximumFractionDigits:2}).format(Number(v))+t(" EGP"," جنيه");
 const area=r.area+" m²";
 const years=Math.floor(r.months/12),months=r.months%12;
 const term=[years?years+t(" years"," سنة"):"",months?months+t(" months"," شهر"):""].filter(Boolean).join(" + ");
 const rows=[t("Property option — ","اختيار عقاري — ")+r.projectName,
 t("Unit: ","الوحدة: ")+r.code+" | "+(r.type||"—"),t("Floor: ","الدور: ")+r.floor,t("Area: ","المساحة: ")+area,
 t("Sale price: ","سعر البيع: ")+money(r.price),t("Payment plan: ","نظام السداد: ")+r.planName,t("Down payment: ","المقدم: ")+money(r.down)];
 if(Number(r.secondDown)>0)rows.push(t("Second down payment: ","المقدم الثاني: ")+money(r.secondDown));
 rows.push(t("Term: ","مدة السداد: ")+term,t("Highest scheduled payment in a "+(r.interval===3?"3-month":"monthly")+" period: ","أعلى دفعة مجدولة خلال "+(r.interval===3?"3 شهور: ":"شهر: "))+money(r.peakPayment),t("Maintenance (separate): ","الصيانة (منفصلة): ")+money(r.maintenance),
 t("Price and availability subject to confirmation before issuing the final offer.","السعر والإتاحة قابلان للتحديث ويتم تأكيدهما عند إصدار الأوفر النهائي."));
 return rows.join("\n");
}
