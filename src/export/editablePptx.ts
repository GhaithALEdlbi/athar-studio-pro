import type PptxGenJS from 'pptxgenjs';
import type {Slide} from '../domain/types';

const hex=(value:string)=>/^#[0-9a-f]{6}$/i.test(value)?value.slice(1):null;

/** Use native PowerPoint elements only when the slide can be represented without losing other content. */
export function canExportEditable(slide:Slide):boolean {
  return !slide.backgroundImage&&!!hex(slide.background)&&slide.elements.filter((item)=>!item.hidden).every((item)=>{
    if(item.kind==='text')return !!hex(item.color)&&(item.background==='transparent'||!!hex(item.background))&&!item.reveal;
    if(item.kind==='shape')return ['rectangle','circle','triangle','diamond','line','arrow','star'].includes(item.shape)&&(item.fill==='transparent'||!!hex(item.fill))&&(item.stroke==='transparent'||!!hex(item.stroke))&&!item.reveal;
    return false;
  });
}

export function addEditableSlide(pptx:PptxGenJS,source:Slide):void {
  const slide=pptx.addSlide();slide.background={color:hex(source.background)||'FFFFFF'};
  const shapes={rectangle:'rect',circle:'ellipse',triangle:'triangle',diamond:'diamond',line:'line',arrow:'rightArrow',star:'star5'} as const;
  for(const item of source.elements){
    if(item.hidden)continue;
    const box={x:item.x/120,y:item.y/120,w:item.width/120,h:item.height/120,rotate:item.rotation,transparency:Math.round((1-item.opacity)*100)};
    if(item.kind==='text')slide.addText(item.text,{...box,fontFace:item.fontFamily.split(',')[0].trim(),fontSize:item.fontSize*.6,color:hex(item.color)||'000000',bold:item.fontWeight>=600,align:item.align,valign:'top',rtlMode:true,margin:item.padding*.6,breakLine:false,...(hex(item.background)?{fill:{color:hex(item.background)!}}:{})});
    if(item.kind==='shape')slide.addShape(shapes[item.shape],{...box,fill:item.fill==='transparent'?{color:'FFFFFF',transparency:100}:{color:hex(item.fill)||'FFFFFF'},line:item.stroke==='transparent'?{color:'FFFFFF',transparency:100}:{color:hex(item.stroke)||'000000',width:item.strokeWidth*.6}});
  }
  if(source.notes)slide.addNotes(source.notes);
}
