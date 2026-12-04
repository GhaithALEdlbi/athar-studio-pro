import type {SlideElement} from './types';

/** Old projects use layer order; equal explicit numbers reveal together. */
export const revealStep=(element:SlideElement,index:number):number=>
  typeof element.revealOrder==='number'&&Number.isFinite(element.revealOrder)?Math.max(1,Math.min(999,Math.round(element.revealOrder))):index+1;

export function revealGroups(elements:SlideElement[]):number[]{
  return [...new Set(elements.flatMap((element,index)=>element.reveal&&!element.hidden?[revealStep(element,index)]:[]))].sort((a,b)=>a-b);
}
