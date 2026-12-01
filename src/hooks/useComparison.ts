"use client";
import {useEffect,useState} from "react";
import {normalizeComparison,comparisonKey,COMPARISON_LIMIT,type ComparisonRef} from "@/lib/comparison";
const storage="atelier-comparison-v1",eventName="atelier-comparison";
function read(){try{return normalizeComparison(JSON.parse(sessionStorage.getItem(storage)||"[]"));}catch{return [];}}
export function useComparison(){
 const [items,setItems]=useState<ComparisonRef[]>([]);
 useEffect(()=>{const sync=()=>setItems(read());sync();window.addEventListener(eventName,sync);return()=>window.removeEventListener(eventName,sync);},[]);
 function change(next:ComparisonRef[]){const clean=normalizeComparison(next);try{sessionStorage.setItem(storage,JSON.stringify(clean));}catch{return false;}setItems(clean);window.dispatchEvent(new Event(eventName));return true;}
 function toggle(ref:ComparisonRef){const current=read(),key=comparisonKey(ref);if(current.some(x=>comparisonKey(x)===key))return change(current.filter(x=>comparisonKey(x)!==key));if(current.length>=COMPARISON_LIMIT)return false;return change([...current,ref]);}
 function merge(refs:ComparisonRef[]){const current=read(),next=normalizeComparison([...current,...refs]);if(new Set([...current,...refs].map(comparisonKey)).size>COMPARISON_LIMIT)return false;return change(next);}
 return {items,toggle,merge,clear:()=>change([])};
}
