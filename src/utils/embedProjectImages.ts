import {imageFromUrl,prepareImage} from './images';

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const portable=(value:string)=>/^data:image\/(png|jpeg|webp|gif);base64,/i.test(value);

/** Embed linked pictures before normalization strips non-portable URLs. Never execute imported HTML. */
export async function embedProjectImages(raw:unknown,onProgress?:(done:number,total:number)=>void){
  const project=structuredClone(raw),targets:{owner:Record<string,unknown>;key:string;source:string}[]=[];
  const add=(owner:Record<string,unknown>,key:string)=>{const source=owner[key];if(typeof source==='string'&&source&&!portable(source))targets.push({owner,key,source})};
  const visit=(slide:unknown)=>{
    if(!record(slide))return;
    add(slide,'backgroundImage');add(slide,'image');
    if(Array.isArray(slide.elements))for(const item of slide.elements.slice(0,500)){if(record(item)&&item.kind==='image')add(item,'src')}
  };
  if(record(project)){
    if(Array.isArray(project.slides))project.slides.slice(0,300).forEach(visit);
    if(Array.isArray(project.customTemplates))project.customTemplates.slice(0,100).forEach((item)=>{if(record(item))visit(item.slide)});
  }
  const sources=[...new Set(targets.map((target)=>target.source))];
  const embedded=new Map<string,string>();let failed=0;
  for(const [index,source] of sources.entries()){
    onProgress?.(index+1,sources.length);
    if(index>=20){failed++;continue}
    try{const image=await prepareImage(await imageFromUrl(source));embedded.set(source,image.src)}catch{failed++}
  }
  for(const target of targets)target.owner[target.key]=embedded.get(target.source)||'';
  return {project,embedded:embedded.size,failed};
}
