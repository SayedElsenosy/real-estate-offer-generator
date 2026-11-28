const forbidden=/[\p{N}\p{Cf}\p{Cc}]|https?:|www\.|@|خصم|ضمان|مضمون|أرخص|ارخص|أعلى|اعلى|عائد|أرباح|ارباح|حجز فوري|الأخير|الاخير|نفاد|لفترة محدودة|سعر ثابت|بدون مقدم|مجاني|\bEGP\b/iu;
export function parseBrokerCopy(result:unknown){
 const response=(result as {response?:unknown})?.response;
 let data:unknown;
 try{data=typeof response==="string"?JSON.parse(response):response;}catch{return null;}
 if(!data||typeof data!=="object")return null;
 const obj=data as {opening?:unknown;closing?:unknown};
 function line(value:unknown){if(typeof value!=="string")return null;const s=value.trim();return s.length>=20&&s.length<=180&&/\p{Script=Arabic}/u.test(s)&&!forbidden.test(s)&&!/[<>]/.test(s)?s:null;}
 const opening=line(obj.opening),closing=line(obj.closing);
 return opening&&closing?{opening,closing}:null;
}
