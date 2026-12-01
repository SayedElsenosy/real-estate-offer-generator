import {rgb,type PDFDocument,type PDFPage} from "pdf-lib";
import {aqmarSiteBuildings,AQMAR_SITE_WIDTH,AQMAR_SITE_HEIGHT,type AqmarBuildingId} from "@/lib/aqmar-site-map";
export async function drawAqmarMaster(pdf:PDFDocument,page:PDFPage,data:string,building:AqmarBuildingId,frame:{x:number;y:number;width:number;height:number}){
 const m=/^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);if(!m)throw Error("Invalid AQMAR source image");
 const image=await pdf.embedJpg(Uint8Array.from(atob(m[1]),c=>c.charCodeAt(0)));
 const scale=Math.min(frame.width/image.width,frame.height/image.height),w=image.width*scale,h=image.height*scale,x=frame.x+(frame.width-w)/2,y=frame.y+(frame.height-h)/2;
 page.drawImage(image,{x,y,width:w,height:h});
 const target=aqmarSiteBuildings.find(s=>s.id===building);if(!target)return;
 const px=x+target.cx/AQMAR_SITE_WIDTH*w,py=y+(1-target.cy/AQMAR_SITE_HEIGHT)*h,rx=target.rx/AQMAR_SITE_WIDTH*w+3,ry=target.ry/AQMAR_SITE_HEIGHT*h+3;
 page.drawEllipse({x:px,y:py,xScale:rx,yScale:ry,borderColor:rgb(1,1,1),borderWidth:5});
 page.drawEllipse({x:px,y:py,xScale:rx,yScale:ry,borderColor:rgb(.77,.36,.06),borderWidth:3});
}
