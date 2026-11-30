import {blankSlide, createProject, getTheme, textElement, uid} from './factories';
import type {Project, SlideElement} from './types';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

const safeString = (value: unknown, fallback = '', max = 50_000) =>
  typeof value === 'string' ? value.slice(0, max) : fallback;

const sanitizeDataImage = (value: unknown) =>
  typeof value === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(value) ? value : '';

const sanitizeElement = (value: unknown): SlideElement | null => {
  if (!isRecord(value) || typeof value.kind !== 'string') return null;
  const allowed = ['text','image','shape','timeline','comparison','pyramid','stats','quote','quiz'];
  if (!allowed.includes(value.kind)) return null;
  const copy = structuredClone(value) as unknown as SlideElement;
  copy.id = safeString(copy.id, uid(copy.kind), 120);
  copy.name = safeString(copy.name, copy.kind, 160);
  copy.x = Math.max(-1600, Math.min(3200, Number(copy.x) || 0));
  copy.y = Math.max(-900, Math.min(1800, Number(copy.y) || 0));
  copy.width = Math.max(20, Math.min(3200, Number(copy.width) || 200));
  copy.height = Math.max(20, Math.min(1800, Number(copy.height) || 100));
  copy.rotation = Math.max(-360, Math.min(360, Number(copy.rotation) || 0));
  copy.opacity = Math.max(0, Math.min(1, Number(copy.opacity) || 1));
  copy.locked = Boolean(copy.locked);
  copy.hidden = Boolean(copy.hidden);
  if (copy.kind === 'image') copy.src = sanitizeDataImage(copy.src);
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
      customTemplates:[],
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

