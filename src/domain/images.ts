import {CANVAS_WIDTH,CANVAS_HEIGHT,type ImageElement,type Theme} from './types';
import {uid} from './factories';
import type {PreparedImage} from '../utils/images';

export function imagePlacement(width:number,height:number,point={x:800,y:450}) {
  const ratio=Math.min(1,720/width,500/height);
  const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
  return {width:w,height:h,x:Math.round(Math.max(0,Math.min(CANVAS_WIDTH-w,point.x-w/2))),y:Math.round(Math.max(0,Math.min(CANVAS_HEIGHT-h,point.y-h/2)))};
}
export const imageAdjustmentDefaults={positionX:50,positionY:50,imageZoom:1,flipX:false,flipY:false};
export function createImageElement(image:PreparedImage,theme:Theme,point?:{x:number;y:number}):ImageElement {
  return {id:uid('image'),kind:'image',name:image.name,...imagePlacement(image.width,image.height,point),rotation:0,opacity:1,locked:false,hidden:false,src:image.src,alt:image.name,fit:'contain',borderRadius:theme.radius,borderColor:'transparent',borderWidth:0,shadow:0,filter:'none',naturalWidth:image.width,naturalHeight:image.height,lockAspectRatio:true,...imageAdjustmentDefaults};
}
export function imagePresentation(element:ImageElement) {
  const clamp=(n:number|undefined,fallback:number,min:number,max:number)=>Number.isFinite(n)?Math.min(max,Math.max(min,n!)):fallback;
  const x=clamp(element.positionX,50,0,100),y=clamp(element.positionY,50,0,100),zoom=clamp(element.imageZoom,1,1,3);
  return {objectPosition:`${x}% ${y}%`,transform:`scale(${element.flipX?-zoom:zoom}, ${element.flipY?-zoom:zoom})`,transformOrigin:`${x}% ${y}%`};
}
