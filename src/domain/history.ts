import type {HistoryState, ImageElement, Project} from './types';
import {imageAdjustmentDefaults} from './images';

export type HistoryAction =
  | {type:'import-images';projectId:string;slideId:string;images:ImageElement[];replaceId?:string}
  | {type:'replace-image-everywhere';projectId:string;source:string;image:ImageElement}
  | {type:'commit'; project:Project}
  | {type:'replace'; project:Project}
  | {type:'undo'}
  | {type:'redo'}
  | {type:'reset'; project:Project};

const MAX_HISTORY = 80;

export const historyReducer = (state: HistoryState, action: HistoryAction): HistoryState => {
  if(action.type==='replace-image-everywhere'){
    if(state.present.id!==action.projectId||!action.source)return state;
    const project=structuredClone(state.present);let changed=false;
    const replace=(slide:Project['slides'][number])=>{if(slide.backgroundImage===action.source){slide.backgroundImage=action.image.src;changed=true}for(const item of slide.elements)if(item.kind==='image'&&!item.locked&&item.src===action.source){item.src=action.image.src;item.alt=action.image.alt;item.name=action.image.name;item.naturalWidth=action.image.naturalWidth;item.naturalHeight=action.image.naturalHeight;changed=true}};
    project.slides.forEach(replace);project.customTemplates.forEach((template)=>replace(template.slide));
    if(!changed)return state;project.updatedAt=Date.now();
    return {past:[...state.past.slice(-(MAX_HISTORY-1)),state.present],present:project,future:[]};
  }
  if(action.type==='import-images'){
    if(state.present.id!==action.projectId||!action.images.length)return state;
    const slide=state.present.slides.find((item)=>item.id===action.slideId);
    if(!slide)return state;
    const target=action.replaceId?slide.elements.find((item)=>item.id===action.replaceId):null;
    if(action.replaceId&&(!target||target.kind!=='image'||target.locked))return state;
    const project=structuredClone(state.present),updated=project.slides.find((item)=>item.id===action.slideId)!;
    if(target){const image=action.images[0];Object.assign(updated.elements.find((item)=>item.id===target.id)!,{src:image.src,alt:image.alt,name:image.name,naturalWidth:image.naturalWidth,naturalHeight:image.naturalHeight,...imageAdjustmentDefaults})}
    else updated.elements.push(...action.images);
    project.updatedAt=Date.now();
    return {past:[...state.past.slice(-(MAX_HISTORY-1)),state.present],present:project,future:[]};
  }
  if (action.type === 'reset') return {past:[],present:action.project,future:[]};
  if (action.type === 'replace') return {...state,present:action.project};
  if (action.type === 'commit') {
    if (JSON.stringify(state.present) === JSON.stringify(action.project)) return state;
    return {past:[...state.past.slice(-(MAX_HISTORY - 1)),state.present],present:action.project,future:[]};
  }
  if (action.type === 'undo') {
    const previous = state.past.at(-1);
    return previous ? {past:state.past.slice(0,-1),present:previous,future:[state.present,...state.future]} : state;
  }
  const next = state.future[0];
  return next ? {past:[...state.past,state.present],present:next,future:state.future.slice(1)} : state;
};

