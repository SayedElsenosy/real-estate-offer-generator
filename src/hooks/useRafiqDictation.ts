"use client";
import {useEffect,useRef,useState} from "react";
type Recognition={
 lang:string;continuous:boolean;interimResults:boolean;maxAlternatives:number;
 onresult:((event:{resultIndex:number;results:ArrayLike<{isFinal:boolean;0:{transcript:string}}>})=>void)|null;
 onerror:((event:{error:string})=>void)|null;onend:(()=>void)|null;
 start():void;stop():void;abort():void;
};
type RecognitionConstructor=new()=>Recognition;
function engine(){const w=window as unknown as {SpeechRecognition?:RecognitionConstructor;webkitSpeechRecognition?:RecognitionConstructor};return w.SpeechRecognition||w.webkitSpeechRecognition;}
export function useRafiqDictation(active:boolean,language:string,onText:(value:string)=>void){
 const [supported,setSupported]=useState(false),[listening,setListening]=useState(false),[error,setError]=useState("");
 const session=useRef<Recognition|null>(null),callback=useRef(onText);callback.current=onText;
 useEffect(()=>{setSupported(!!engine());return()=>{const r=session.current;session.current=null;if(r){r.onresult=null;r.onerror=null;r.onend=null;try{r.abort();}catch{}}};},[]);
 useEffect(()=>{if(!active){const r=session.current;session.current=null;if(r){r.onresult=null;r.onerror=null;r.onend=null;try{r.abort();}catch{}}setListening(false);setError("");}},[active]);
 function toggle(){
  if(session.current){try{session.current.stop();}catch{}return;}
  const C=engine();if(!C){setError("unsupported");return;}
  const r=new C();session.current=r;r.lang=language==="ar"?"ar-EG":"en-US";r.continuous=false;r.interimResults=false;r.maxAlternatives=1;setError("");setListening(true);
  r.onresult=e=>{if(session.current!==r)return;const parts:string[]=[];for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)parts.push(e.results[i][0].transcript);if(parts.length)callback.current(parts.join(" "));};
  r.onerror=e=>{if(session.current!==r)return;setError(e.error);session.current=null;setListening(false);};
  r.onend=()=>{if(session.current===r){session.current=null;setListening(false);}};
  try{r.start();}catch{session.current=null;setListening(false);setError("unavailable");}
 }
 return {supported,listening,error,toggle};
}
