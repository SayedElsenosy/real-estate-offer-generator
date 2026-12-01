"use client";
import {useEffect,useState} from "react";
import {normalizeFollows,followKey,type Follow} from "@/lib/notification-filters";
const key="atelier-notice-follows",event="atelier-notice-follows-change";
function read(){try{return normalizeFollows(JSON.parse(localStorage.getItem(key)||"[]"));}catch{return [];}}
export function useNoticeFollows(){
 const [follows,setFollows]=useState<Follow[]>([]);
 useEffect(()=>{const sync=()=>setFollows(read());sync();window.addEventListener(event,sync);window.addEventListener("storage",sync);return()=>{window.removeEventListener(event,sync);window.removeEventListener("storage",sync);};},[]);
 function update(next:Follow[]){const clean=normalizeFollows(next);try{localStorage.setItem(key,JSON.stringify(clean));}catch{return false;}setFollows(clean);window.dispatchEvent(new Event(event));return true;}
 function add(f:Follow){const current=read();if(current.some(x=>followKey(x)===followKey(f)))return true;if(current.length>=100)return false;return update([...current,f]);}
 function remove(f:Follow){return update(read().filter(x=>followKey(x)!==followKey(f)));}
 return {follows,add,remove};
}
