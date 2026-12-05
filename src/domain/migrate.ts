import {blankSlide, createProject, getTheme, textElement, uid} from './factories';
import type {Project, SlideElement} from './types';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const safeString = (value: unknown, fallback = '', max = 50_000) =>
  typeof value === 'string' ? value.slice(0, max) : fallback;

const sanitizeDataImage = (value: unknown) =>
  typeof value === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(value) ? value : '';

const sanitizeElement = (value: unknown): SlideElement | null => {
  if (!isRecord(value) || typeof value.kind !== 'string') return null;
  const allowed = ['text','image','shape','timeline','comparison','pyramid','stats','quote','quiz','table','media','chart','map'];
  if (!allowed.includes(value.kind)) return null;
  const copy = structuredClone(value) as unknown as SlideElement;
  copy.id = safeString(copy.id, uid(copy.kind), 120);
  copy.name = safeString(copy.name, copy.kind, 160);
  copy.x = Math.max(-1600, Math.min(3200, Number(copy.x) || 0));
  copy.y = Math.max(-900, Math.min(1800, Number(copy.y) || 0));
  copy.width = Math.max(20, Math.min(3200, Number(copy.width) || 200));
  copy.height = Math.max(20, Math.min(1800, Number(copy.height) || 100));
  copy.rotation = Math.max(-360, Math.min(360, Number(copy.rotation) || 0));
  copy.opacity = Math.max(0, Math.min(1, Number.isFinite(Number(copy.opacity)) ? Number(copy.opacity) : 1));
  copy.locked = Boolean(copy.locked);
  copy.hidden = Boolean(copy.hidden);
  copy.reveal = Boolean(copy.reveal);
  if(typeof copy.revealOrder==='number'&&Number.isFinite(copy.revealOrder))copy.revealOrder=Math.max(1,Math.min(999,Math.round(copy.revealOrder)));else delete copy.revealOrder;
  if(copy.kind==='text'){
    copy.text=safeString(copy.text,'',50000);
    copy.spans=(Array.isArray(copy.spans)?copy.spans:[]).slice(0,200).filter((span)=>span&&Number.isInteger(span.start)&&Number.isInteger(span.end)&&span.start>=0&&span.end>span.start&&span.end<=copy.text.length).map((span)=>({start:span.start,end:span.end,bold:!!span.bold,color:typeof span.color==='string'&&/^#[0-9a-f]{6}$/i.test(span.color)?span.color:undefined}));
  }
  if (copy.kind === 'image') {
    copy.src=sanitizeDataImage(copy.src);
    copy.alt=safeString(copy.alt,'',2000);
    copy.fit=['cover','contain','fill'].includes(copy.fit)?copy.fit:'contain';
    copy.filter=['none','grayscale','sepia','contrast'].includes(copy.filter)?copy.filter:'none';
    const clamp=(n:unknown,fallback:number,min:number,max:number)=>Number.isFinite(Number(n))?Math.max(min,Math.min(max,Number(n))):fallback;
    copy.positionX=clamp(copy.positionX,50,0,100);copy.positionY=clamp(copy.positionY,50,0,100);
    copy.imageZoom=clamp(copy.imageZoom,1,1,3);
    copy.naturalWidth=clamp(copy.naturalWidth,0,0,48000000);copy.naturalHeight=clamp(copy.naturalHeight,0,0,48000000);
    copy.flipX=Boolean(copy.flipX);copy.flipY=Boolean(copy.flipY);copy.lockAspectRatio=copy.lockAspectRatio!==false;
    copy.borderRadius=clamp(copy.borderRadius,0,0,1000);copy.borderWidth=clamp(copy.borderWidth,0,0,100);copy.shadow=clamp(copy.shadow,0,0,100);
    // Thin panoramic images may legitimately have a frame dimension below 20px.
    copy.width=clamp(value.width,200,1,3200);copy.height=clamp(value.height,100,1,1800);
  }
  if (copy.kind === 'media') copy.src=typeof copy.src==='string'&&/^data:(audio\/(mpeg|ogg|wav|x-wav)|video\/(mp4|webm));base64,/i.test(copy.src)?copy.src:'';
  if(copy.kind==='quiz'){
    copy.mode=['single','multi','true-false','order','match','fill','reveal'].includes(String(copy.mode))?copy.mode:'single';
    copy.question=safeString(copy.question,'سؤال',2000);
    copy.options=(Array.isArray(copy.options)?copy.options:[]).slice(0,12).map((option)=>({id:safeString(option?.id,uid('option'),120),text:safeString(option?.text,'',1000),match:safeString(option?.match,'',1000)}));
    copy.correctIndex=Math.max(0,Math.min(copy.options.length-1,Number(copy.correctIndex)||0));
    copy.correctIndices=Array.isArray(copy.correctIndices)?copy.correctIndices.filter((item)=>Number.isInteger(item)&&item>=0&&item<copy.options.length):[copy.correctIndex];
    copy.answerText=safeString(copy.answerText,'',1000);
    copy.explanation=safeString(copy.explanation,'',2000);
    copy.hint=safeString(copy.hint,'',1000);
    copy.correctTargetId=safeString(copy.correctTargetId,'',120);copy.wrongTargetId=safeString(copy.wrongTargetId,'',120);
  }
  if(copy.kind==='chart'){
    copy.title=safeString(copy.title,'مخطط',200);
    copy.chartType=['bar','line','pie'].includes(copy.chartType)?copy.chartType:'bar';
    copy.items=(Array.isArray(copy.items)?copy.items:[]).slice(0,12).map((item)=>({id:safeString(item?.id,uid('data'),120),label:safeString(item?.label,'',120),value:Math.max(0,Math.min(1_000_000,Number(item?.value)||0)),color:safeString(item?.color,'#8b7cff',30)}));
  }
  if(copy.kind==='map'){
    copy.title=safeString(copy.title,'فكرة رئيسة',200);
    copy.mapType=copy.mapType==='tree'?'tree':'mindmap';
    copy.nodes=(Array.isArray(copy.nodes)?copy.nodes:[]).slice(0,20).map((node)=>({id:safeString(node?.id,uid('node'),120),parentId:typeof node?.parentId==='string'?node.parentId:null,label:safeString(node?.label,'',200),color:safeString(node?.color,'#8b7cff',30)}));
  }
  if (copy.kind === 'table') {
    const cells=Array.isArray(copy.cells)?copy.cells:[];
    copy.cells=cells.slice(0,30).map((row)=>Array.isArray(row)?row.slice(0,12).map((cell)=>safeString(cell,'',2000)):[]);
    if(!copy.cells.length||!copy.cells[0].length)copy.cells=[['عنوان','عنوان'],['محتوى','محتوى']];
    const count=Math.max(...copy.cells.map((row)=>row.length));
    copy.cells=copy.cells.map((row)=>Array.from({length:count},(_,i)=>row[i]??''));
    copy.fontSize=Math.max(14,Math.min(100,Number(copy.fontSize)||30));
    copy.header=Boolean(copy.header);
  }
  return copy;
};

export const normalizeProject = (raw: unknown): Project => {
  if (!isRecord(raw)) throw new Error('ملف المشروع غير صالح');
  if (raw.version === 2 && Array.isArray(raw.slides)) {
    const seed = createProject(safeString(raw.title,'مشروع مستورد',160));
    const project: Project = {
      ...seed,
      id:safeString(raw.id,uid('project'),120),
      title:safeString(raw.title,'مشروع مستورد',160),
      themeId:safeString(raw.themeId,'midnight',80),
      createdAt:Number(raw.createdAt)||Date.now(),
      updatedAt:Date.now(),
      slides:raw.slides.slice(0,300).filter(isRecord).map((slide)=>({
        id:safeString(slide.id,uid('slide'),120),
        name:safeString(slide.name,'شريحة',160),
        background:safeString(slide.background,'#ffffff',120),
        backgroundImage:sanitizeDataImage(slide.backgroundImage),
        elements:(Array.isArray(slide.elements)?slide.elements:[]).slice(0,500).map(sanitizeElement).filter((item):item is SlideElement=>Boolean(item)),
        notes:safeString(slide.notes,'',20_000),
        transition:['fade','slide','zoom','none'].includes(String(slide.transition)) ? slide.transition as 'fade'|'slide'|'zoom'|'none' : 'fade',
      })),
      customTemplates:Array.isArray(raw.customTemplates)?raw.customTemplates.slice(0,100).filter(isRecord).map((template)=>{
        const source=isRecord(template.slide)?template.slide:{};
        return {id:safeString(template.id,uid('template'),120),name:safeString(template.name,'قالب خاص',160),createdAt:Number(template.createdAt)||Date.now(),slide:{
          ...blankSlide(getTheme(seed),safeString(source.name,'قالب',160)),
          background:safeString(source.background,'#ffffff',120),
          backgroundImage:sanitizeDataImage(source.backgroundImage),
          elements:Array.isArray(source.elements)?source.elements.slice(0,500).map(sanitizeElement).filter((item):item is SlideElement=>Boolean(item)):[],
          notes:safeString(source.notes,'',20_000),
          transition:['fade','slide','zoom','none'].includes(String(source.transition))?source.transition as 'fade'|'slide'|'zoom'|'none':'fade',
        }};
      }):[],
    };
    if (!project.slides.length) project.slides = seed.slides;
    if (isRecord(raw.customTheme)) project.customTheme = raw.customTheme as unknown as Project['customTheme'];
    return project;
  }
  return migrateLegacyProject(raw);
};

const migrateLegacyProject = (raw: Record<string, unknown>): Project => {
  const title = safeString(raw.title,'مشروع مستورد من أَثَر 0.1',160);
  const project = createProject(title);
  const legacySlides = Array.isArray(raw.slides) ? raw.slides.filter(isRecord) : [];
  if (!legacySlides.length) return project;
  const theme = getTheme(project);
  project.slides = legacySlides.slice(0,300).map((legacy,index)=>{
    const slide = blankSlide(theme,safeString(legacy.title,`شريحة ${index+1}`,160));
    const titleEl = textElement(theme,{text:safeString(legacy.title,'عنوان الشريحة'),x:120,y:90,width:1250,height:150,fontSize:58});
    const bodyParts = [legacy.subtitle,legacy.body,legacy.quote,Array.isArray(legacy.items)?legacy.items.join('\n• '):''].map((part)=>safeString(part)).filter(Boolean);
    const bodyEl = textElement(theme,{name:'المحتوى',text:bodyParts.join('\n\n'),x:130,y:290,width:1220,height:430,fontSize:30,fontWeight:400,fontFamily:theme.bodyFont,color:theme.muted,lineHeight:1.55});
    slide.elements=[titleEl,bodyEl];
    const src=sanitizeDataImage(legacy.image);
    if(src){bodyEl.width=650;slide.elements.push({...({id:uid('image'),kind:'image',name:'صورة',x:850,y:275,width:620,height:460,rotation:0,opacity:1,locked:false,hidden:false,src,alt:'',fit:'cover',borderRadius:theme.radius,borderColor:'transparent',borderWidth:0,shadow:18,filter:'none'} as const)});}
    slide.notes=safeString(legacy.notes,'',20_000);
    return slide;
  });
  project.updatedAt=Date.now();
  return project;
};

