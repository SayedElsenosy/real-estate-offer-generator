import {env} from "cloudflare:workers";
import {verifySenderToken} from "@/lib/broker-sender-token";
import {verifyBrokerIdentity} from "@/lib/broker-oidc";
import {parseBrokerCopy} from "@/lib/broker-ai-copy";
export const dynamic="force-dynamic";
export async function POST(req:Request){
 const headers={"Cache-Control":"private, no-store"};
 const auth=req.headers.get("authorization")||"";
 if(!auth.startsWith("Bearer ")||!(await verifySenderToken(auth.slice(7))||await verifyBrokerIdentity(auth.slice(7))))return Response.json({ok:false},{status:401,headers});
 try{
 const {date,category}=await req.json();
 if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!["shop","showroom","office","restaurant","clinic"].includes(category))return Response.json({ok:false},{status:400,headers});
 if(!env.BROKER_AI)return Response.json({ok:false},{status:503,headers});
 const result=await env.BROKER_AI.run("@cf/google/gemma-4-26b-a4b-it",{
 messages:[{role:"system",content:"اكتب افتتاحية جذابة ودعوة للتواصل قصيرتين باللغة العربية المصرية، مهذبتين وموجهتين لشركاء التسويق العقاري لمراجعة ملخص إتاحات مشروع كايرو بلازا. لا تذكر أي رقم أو سعر أو ادعاء أو خصم أو موقع أو وعد أو ميزة أو رابط أو دعوة ملحة. لا تخترع معلومات. أعد JSON فقط بمفتاحي opening وclosing، كل قيمة جملة واحدة."},{role:"user",content:"التاريخ "+date+". الحملة تعرض أنشطة ومساحات متنوعة في كايرو بلازا، فلا تفترض نشاطًا واحدًا. ابدأ بسؤال عن احتياج عميل البروكر واكتب دعوة لإرسال النشاط والمساحة المطلوبة. لا تذكر الصيانة ولا جمل ملخص الوحدات أو تفاصيل جدول السداد حسب الأوفر أو تواصلوا معنا لمراجعة الإتاحات أو الأسعار والإتاحات قابلة للتحديث."}],max_completion_tokens:300,chat_template_kwargs:{enable_thinking:false},temperature:0.85,response_format:{type:"json_object"}});
 const copy=parseBrokerCopy(result);
 return Response.json(copy?{ok:true,...copy}:{ok:false},{status:copy?200:422,headers});
 }catch{return Response.json({ok:false},{status:503,headers});}
}
