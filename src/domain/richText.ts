import type {TextElement} from './types';

export function textSegments(element:TextElement){
  const spans=(element.spans||[]).filter((span)=>span.start>=0&&span.end>span.start&&span.end<=element.text.length);
  const boundaries=[...new Set([0,element.text.length,...spans.flatMap((span)=>[span.start,span.end])])].sort((a,b)=>a-b);
  return boundaries.slice(0,-1).map((start,index)=>{const end=boundaries[index+1],cover=spans.filter((span)=>span.start<=start&&span.end>=end);return {text:element.text.slice(start,end),bold:cover.some((span)=>span.bold),color:[...cover].reverse().find((span)=>span.color)?.color}});
}

/** Preserve formatting outside an edit and extend formatting across edits inside a span. */
export function adjustTextSpans(oldText:string,newText:string,spans:NonNullable<TextElement['spans']>):NonNullable<TextElement['spans']>{
  let start=0;while(start<oldText.length&&start<newText.length&&oldText[start]===newText[start])start++;
  let oldEnd=oldText.length,newEnd=newText.length;
  while(oldEnd>start&&newEnd>start&&oldText[oldEnd-1]===newText[newEnd-1]){oldEnd--;newEnd--}
  const delta=newEnd-oldEnd;
  return spans.map((span)=>{
    if(span.end<=start)return span;
    if(span.start>=oldEnd)return {...span,start:span.start+delta,end:span.end+delta};
    return {...span,start:span.start<=start?span.start:start,end:span.end>=oldEnd?span.end+delta:newEnd};
  }).filter((span)=>span.start>=0&&span.end>span.start&&span.end<=newText.length);
}
