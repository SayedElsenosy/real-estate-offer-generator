"use client";
import {useNoticeFollows} from "@/hooks/useNoticeFollows";
import {followKey,type Follow} from "@/lib/notification-filters";
import {useLanguage} from "@/components/LanguageProvider";
export function FollowUnitButton({item}:{item:Follow}){
 const {language}=useLanguage(),ar=language==="ar",{follows,add,remove}=useNoticeFollows();
 const active=follows.some(f=>followKey(f)===followKey(item));
 return <button className="btn soft" type="button" aria-pressed={active} disabled={!active&&follows.length>=100} onClick={()=>active?remove(item):add(item)}>{active?(ar?"إلغاء متابعة الوحدة":"Unfollow unit"):(ar?"🔔 متابعة تغييرات الوحدة":"🔔 Follow unit changes")}</button>;
}
