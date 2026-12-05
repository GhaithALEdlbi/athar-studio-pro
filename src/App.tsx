import {useCallback,useEffect,useMemo,useReducer,useRef,useState} from 'react';
import {ImagePlus,Keyboard,Minus,Plus} from 'lucide-react';
import {Dashboard} from './components/Dashboard';
import {EditorSidebar} from './components/EditorSidebar';
import {Inspector} from './components/Inspector';
import {Presenter} from './components/Presenter';
import {SlideCanvas} from './components/SlideCanvas';
import {Topbar} from './components/Topbar';
import {cloneSlide,createProject,getTheme,THEMES,uid} from './domain/factories';
import {historyReducer} from './domain/history';
import {auditProject} from './domain/audit';
import {createLesson,type LessonInput} from './domain/lesson';
import {normalizeProject} from './domain/migrate';
import {moveById} from './domain/operations';
import type {ImageElement,Project,Slide,SlideElement,StoredProjectSummary,Theme} from './domain/types';
import {buildStandaloneHtml} from './export/standalone';
import {exportPdf,exportPngArchive,exportPowerPoint} from './export/visual';
import {canExportEditable} from './export/editablePptx';
import {deleteProject,duplicateStoredProject,exportAllProjects,listProjects,listVersions,loadProject,loadVersion,saveProject,saveVersion} from './storage/projects';
import {cleanFileName,downloadBlob,readJsonFile} from './utils/files';
import readyUmarLesson from './data/umar-ready.json';
import {imageFromUrl,imageTransferSources,prepareImage} from './utils/images';
import {createImageElement} from './domain/images';
import {embedProjectImages} from './utils/embedProjectImages';
import {makeProjectArchive,readProjectArchive} from './utils/projectArchive';

type View='dashboard'|'editor'|'presenter';
type SaveState='saved'|'saving'|'error';
let slideClipboard:Slide|null=null;

export default function App(){
  const [view,setView]=useState<View>('dashboard');
  const [history,dispatch]=useReducer(historyReducer,{past:[],present:createProject(),future:[]});
  const [summaries,setSummaries]=useState<StoredProjectSummary[]>([]);
  const [loading,setLoading]=useState(true);
  const [activeSlideId,setActiveSlideId]=useState(history.present.slides[0].id);
  const [selectedIds,setSelectedIds]=useState<string[]>([]);
  const selectedId=selectedIds.at(-1)??null;
  const setSelectedId=(id:string|null)=>setSelectedIds(id?[id]:[]);
  const [zoom,setZoom]=useState(70);
  const [showGrid,setShowGrid]=useState(false);
  const [focusMode,setFocusMode]=useState(false);
  const [auditOpen,setAuditOpen]=useState(false);
  const [versionsOpen,setVersionsOpen]=useState(false);
  const [versions,setVersions]=useState<Awaited<ReturnType<typeof listVersions>>>([]);
  const [exportBusy,setExportBusy]=useState<string|null>(null);
  const [imageStatus,setImageStatus]=useState<string|null>(null);
  const imageJob=useRef(false);
  const projectSession=useRef(0);
  const checkpoint=useRef<{id:string;updatedAt:number;time:number}|null>(null);
  const quotaWarned=useRef(false);
  const copiedStyle=useRef<Partial<SlideElement>|null>(null);
  const copiedKind=useRef<SlideElement['kind']|null>(null);
  const [saveState,setSaveState]=useState<SaveState>('saved');
  const [mobilePanel,setMobilePanel]=useState<'sidebar'|'inspector'|null>(null);
  const [toast,setToast]=useState<{message:string;type:'ok'|'error'}|null>(null);
  const importInput=useRef<HTMLInputElement>(null);
  const saveTimer=useRef<number|undefined>(undefined);
  const project=history.present;
  const slide=project.slides.find((item)=>item.id===activeSlideId)??project.slides[0];
  const element=selectedIds.length===1?slide?.elements.find((item)=>item.id===selectedId)??null:null;
  const theme=useMemo(()=>getTheme(project),[project]);
  const imageContext=useRef({projectId:project.id,slideId:slide.id,view,slideIds:project.slides.map((item)=>item.id)});
  imageContext.current={projectId:project.id,slideId:slide.id,view,slideIds:project.slides.map((item)=>item.id)};
  const issues=useMemo(()=>auditProject(project),[project]);

  const refresh=useCallback(async()=>{setLoading(true);setSummaries(await listProjects());setLoading(false)},[]);
  useEffect(()=>{void refresh()},[refresh]);
  useEffect(()=>{if(!toast)return;const id=window.setTimeout(()=>setToast(null),3200);return()=>clearTimeout(id)},[toast]);
  useEffect(()=>{
    if(view==='dashboard')return;
    setSaveState('saving');window.clearTimeout(saveTimer.current);saveTimer.current=window.setTimeout(()=>{
      void saveProject(project).then(()=>{setSaveState('saved');void refresh()}).catch(()=>setSaveState('error'));
    },650);return()=>window.clearTimeout(saveTimer.current);
  },[project,view,refresh]);
  useEffect(()=>{
    if(view!=='editor')return;
    const timer=window.setInterval(()=>{
      const previous=checkpoint.current;
      if(previous?.id===project.id&&previous.updatedAt===project.updatedAt)return;
      void saveVersion(project).then(()=>{checkpoint.current={id:project.id,updatedAt:project.updatedAt,time:Date.now()}}).catch(()=>{});
      if(!quotaWarned.current&&navigator.storage?.estimate)void navigator.storage.estimate().then(({usage,quota})=>{if(usage&&quota&&usage/quota>.85){quotaWarned.current=true;setToast({type:'error',message:'مساحة التخزين تقترب من الامتلاء؛ صدّر نسخة احتياطية من مشاريعك.'})}}).catch(()=>{});
    },300000);
    return()=>window.clearInterval(timer);
  },[project,view]);

  const commit=useCallback((mutate:(draft:Project)=>void)=>{
    const next=structuredClone(project);mutate(next);next.updatedAt=Date.now();dispatch({type:'commit',project:next});
  },[project]);
  const showError=(message:string)=>setToast({message,type:'error'});
  const showOk=(message:string)=>setToast({message,type:'ok'});
  const open=(next:Project)=>{projectSession.current++;dispatch({type:'reset',project:next});setActiveSlideId(next.slides[0].id);setSelectedId(null);setView('editor')};
  const openStored=async(id:string)=>{const next=await loadProject(id);if(next)open(next);else showError('تعذر فتح المشروع')};
  const create=(themeId:string)=>{const selected=THEMES.find((item)=>item.id===themeId)??THEMES[0];const next=createProject('عرض جديد',selected);void saveProject(next);open(next)};
  const openReadyLesson=async()=>{try{const next=normalizeProject(readyUmarLesson);next.id=uid('project');next.createdAt=Date.now();next.updatedAt=Date.now();await saveProject(next);open(next);showOk('الدرس جاهز للتعديل والعرض')}catch(error){showError(error instanceof Error?error.message:'تعذر فتح الدرس الجاهز')}};
  const importFile=async(file:File)=>{
    if(imageJob.current){showError('انتظر اكتمال استيراد الصور الحالي');return}
    const session=projectSession.current;
    imageJob.current=true;setImageStatus('جارٍ قراءة المشروع وصوره…');
    try{const raw=/\.atharzip$/i.test(file.name)?await readProjectArchive(file):await readJsonFile(file);const embedded=await embedProjectImages(raw,(done,total)=>setImageStatus(`جارٍ تضمين صور المشروع · ${done}/${total}`));const next=normalizeProject(embedded.project);next.id=uid('project');next.title=next.title||file.name.replace(/\.[^.]+$/,'');await saveProject(next);if(projectSession.current===session)open(next);else void refresh();if(embedded.failed)showError(`استُورد المشروع، لكن تعذر تضمين ${embedded.failed} رابط صورة. استبدل الصور الناقصة من خصائصها.`);else showOk('تم استيراد المشروع وتضمين صوره بنجاح')}
    catch(error){showError(error instanceof Error?error.message:'تعذر استيراد المشروع')}
    finally{imageJob.current=false;setImageStatus(null)}
  };
  const importImages=async(sources:Array<File|string>,point?:{x:number;y:number},replaceId?:string)=>{
    if(!sources.length)return;
    if(imageJob.current){showError('انتظر اكتمال استيراد الصور الحالي');return}
    if(sources.length>20){showError('اختر حتى 20 صورة في المرة الواحدة');return}
    const session=projectSession.current,projectId=project.id,slideId=slide.id;
    imageJob.current=true;const images:ImageElement[]=[],errors:string[]=[];
    try{
      for(const [index,source] of (replaceId?sources.slice(0,1):sources).entries()){
        setImageStatus(`جارٍ تضمين الصور · ${index+1}/${replaceId?1:sources.length}`);
        try{
          const file=typeof source==='string'?await imageFromUrl(source):source;
          const image=await prepareImage(file);
          const offset=(index%6)*28;
          images.push(createImageElement(image,theme,{x:(point?.x??800)+offset,y:(point?.y??450)+offset}));
        }catch(error){errors.push(`${typeof source==='string'?'الرابط':source.name}: ${error instanceof Error?error.message:'تعذر استيراد الصورة'}`)}
        if(projectSession.current!==session)return;
      }
      if(!imageContext.current.slideIds.includes(slideId)){showError('أُلغي الاستيراد لأن الشريحة حُذفت');return}
      if(images.length){
        dispatch({type:'import-images',projectId,slideId,images,replaceId});
        if(imageContext.current.slideId===slideId&&imageContext.current.view==='editor')setSelectedIds(replaceId?[replaceId]:images.map((item)=>item.id));
      }
      if(errors.length)showError(`${images.length?`أُضيفت ${images.length} صورة. `:''}${errors.length} لم تُستورد — ${errors[0]}`);
      else showOk(replaceId?'استُبدلت الصورة مع الحفاظ على إطارها':`تم تضمين ${images.length} صورة؛ ستعمل دون إنترنت`);
    }finally{imageJob.current=false;setImageStatus(null)}
  };
  const replaceAsset=async(source:string,file:File)=>{
    if(imageJob.current){showError('انتظر اكتمال استيراد الصور الحالي');return}
    const session=projectSession.current,projectId=project.id;imageJob.current=true;setImageStatus('جارٍ استبدال الصورة في المشروع…');
    try{const image=await prepareImage(file);if(projectSession.current!==session)return;dispatch({type:'replace-image-everywhere',projectId,source,image:createImageElement(image,theme)});showOk('استُبدلت الصورة في الشرائح والقوالب؛ العناصر المقفلة لم تتغير')}
    catch(error){showError(error instanceof Error?error.message:'تعذر استبدال الصورة')}
    finally{imageJob.current=false;setImageStatus(null)}
  };
  useEffect(()=>{
    const paste=(event:ClipboardEvent)=>{
      if(view!=='editor'||(event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable="true"]'))||!event.clipboardData)return;
      const sources=imageTransferSources(event.clipboardData);
      if(sources.length){event.preventDefault();void importImages(sources)}
    };
    window.addEventListener('paste',paste);return()=>window.removeEventListener('paste',paste);
  });
  const imagesPending=()=>{if(!imageJob.current)return false;showError('انتظر اكتمال تضمين الصور قبل التصدير');return true};
  const exportJson=()=>{if(imagesPending())return;downloadBlob(`${cleanFileName(project.title)}.athar.json`,new Blob([JSON.stringify(project,null,2)],{type:'application/json;charset=utf-8'}));showOk('تم حفظ نسخة قابلة للتعديل')};
  const exportArchive=async()=>{if(imagesPending())return;try{const blob=await makeProjectArchive(project);downloadBlob(`${cleanFileName(project.title)}.atharzip`,blob);showOk('تم حفظ المشروع المضغوط مع وسائطه')}catch{showError('تعذر إنشاء ملف المشروع المضغوط')}};
  const exportHtml=()=>{if(imagesPending())return;downloadBlob(`${cleanFileName(project.title)}.html`,new Blob([buildStandaloneHtml(project,theme)],{type:'text/html;charset=utf-8'}));showOk('تم تصدير عرض مستقل يعمل دون إنترنت')};
  const runVisualExport=async(kind:'png'|'pdf'|'pptx')=>{if(exportBusy||imagesPending())return;if(kind==='pptx'){const raster=project.slides.map((slide,index)=>({slide,index})).filter(({slide})=>!canExportEditable(slide));const message=raster.length? `ستُصدّر ${raster.length} من ${project.slides.length} شرائح كصور للحفاظ على شكلها: ${raster.map(({slide,index})=>`${index+1} ـ ${slide.name}`).join('، ')}. بقية الشرائح عناصر قابلة للتحرير. هل تريد المتابعة؟`:'كل الشرائح مدعومة كعناصر قابلة للتحرير. قد تختلف الخطوط حسب الجهاز. هل تريد المتابعة؟';if(!window.confirm(message))return}setExportBusy(`جارٍ تجهيز ${kind.toUpperCase()}…`);try{const onProgress=(done:number,total:number)=>setExportBusy(`جارٍ تجهيز ${kind.toUpperCase()} · ${done}/${total}`);if(kind==='png')await exportPngArchive(project,theme,onProgress);if(kind==='pdf')await exportPdf(project,theme,onProgress);if(kind==='pptx')await exportPowerPoint(project,theme,onProgress);showOk('اكتمل التصدير')}catch(error){showError(error instanceof Error?error.message:'تعذر التصدير')}finally{setExportBusy(null)}};
  const backupAll=async()=>{try{const projects=await exportAllProjects();downloadBlob('athar-backup.json',new Blob([JSON.stringify({format:'athar-backup',version:1,projects},null,2)],{type:'application/json'}));showOk(`تم تصدير ${projects.length} مشاريع`)}catch(error){showError(error instanceof Error?error.message:'تعذر إنشاء النسخة الاحتياطية')}};
  const restoreAll=async(file:File)=>{let restored=0;try{const data=await readJsonFile(file);if(!data||typeof data!=='object'||!('format' in data)||data.format!=='athar-backup'||!('projects' in data)||!Array.isArray(data.projects)||data.projects.some((item:unknown)=>!item||typeof item!=='object'||!('slides' in item)||!Array.isArray(item.slides)))throw new Error('ملف النسخة الاحتياطية غير صالح');const projects=data.projects.map((raw:unknown)=>{const copy=normalizeProject(raw);copy.id=uid('project');copy.title=`${copy.title} — مستعادة`;return copy});for(const item of projects){await saveProject(item);restored++}await refresh();showOk(`تمت استعادة ${projects.length} مشاريع كنسخ جديدة`)}catch(error){await refresh();showError(`تعذرت الاستعادة بعد ${restored} مشاريع: ${error instanceof Error?error.message:'خطأ غير معروف'}`)}};

  const patchSlide=(patch:Partial<Slide>)=>commit((draft)=>{const target=draft.slides.find((item)=>item.id===slide.id);if(target)Object.assign(target,patch)});
  const addSlide=(newSlide:Slide)=>commit((draft)=>{draft.slides.push(newSlide);setActiveSlideId(newSlide.id);setSelectedId(null)});
  const duplicateSlide=(id:string)=>commit((draft)=>{const index=draft.slides.findIndex((item)=>item.id===id);if(index>=0){const copy=cloneSlide(draft.slides[index]);draft.slides.splice(index+1,0,copy);setActiveSlideId(copy.id)}});
  const removeSlide=(id:string)=>commit((draft)=>{if(draft.slides.length===1)return;const index=draft.slides.findIndex((item)=>item.id===id);draft.slides.splice(index,1);setActiveSlideId(draft.slides[Math.max(0,index-1)].id);setSelectedId(null)});
  const reorderSlide=(id:string,direction:-1|1)=>commit((draft)=>{const index=draft.slides.findIndex((item)=>item.id===id),next=index+direction;if(index<0||next<0||next>=draft.slides.length)return;[draft.slides[index],draft.slides[next]]=[draft.slides[next],draft.slides[index]]});
  const moveSlide=(id:string,targetId:string)=>commit((draft)=>{draft.slides=moveById(draft.slides,id,targetId)});
  const patchElement=(id:string,patch:Partial<SlideElement>)=>commit((draft)=>{const target=draft.slides.find((item)=>item.id===slide.id)?.elements.find((item)=>item.id===id);if(target)Object.assign(target,patch)});
  const patchMany=(changes:{id:string;x:number;y:number}[])=>commit((draft)=>{const elements=draft.slides.find((item)=>item.id===slide.id)?.elements??[];for(const change of changes){const item=elements.find((el)=>el.id===change.id);if(item&&!item.locked){item.x=change.x;item.y=change.y}}});
  const selectElement=(id:string|null)=>{if(!id){setSelectedIds([]);return}const target=slide.elements.find((item)=>item.id===id);setSelectedIds(target?.groupId?slide.elements.filter((item)=>item.groupId===target.groupId).map((item)=>item.id):[id])};
  const toggleElement=(id:string)=>setSelectedIds((ids)=>ids.includes(id)?ids.filter((item)=>item!==id):[...ids,id]);
  const copyStyle=()=>{if(!element)return;const keys=element.kind==='text'?['color','fontSize','fontWeight','fontFamily','align','lineHeight','letterSpacing','background','padding','borderRadius']:element.kind==='shape'?['fill','stroke','strokeWidth','borderRadius']:element.kind==='image'?['fit','borderRadius','borderColor','borderWidth','shadow','filter']:[];if(!keys.length){showError('نسخ التنسيق متاح للنصوص والصور والأشكال');return}copiedKind.current=element.kind;copiedStyle.current=Object.fromEntries(keys.map((key)=>[key,(element as unknown as Record<string,unknown>)[key]])) as Partial<SlideElement>;showOk('تم نسخ التنسيق')};
  const pasteStyle=()=>{if(!selectedId||!copiedStyle.current||!element)return;if(element.kind!==copiedKind.current){showError('اختر عنصرًا من النوع نفسه للصق التنسيق');return}patchElement(selectedId,copiedStyle.current);showOk('تم لصق التنسيق')};
  const batch=(action:'left'|'right'|'top'|'bottom'|'center-x'|'center-y'|'space-x'|'space-y'|'group'|'ungroup'|'delete')=>{if(selectedIds.length<2)return;commit((draft)=>{const target=draft.slides.find((item)=>item.id===slide.id);if(!target)return;const items=target.elements.filter((item)=>selectedIds.includes(item.id)&&!item.locked);if(items.length<2)return;const minX=Math.min(...items.map((item)=>item.x)),maxX=Math.max(...items.map((item)=>item.x+item.width)),minY=Math.min(...items.map((item)=>item.y)),maxY=Math.max(...items.map((item)=>item.y+item.height));if(action==='delete'){target.elements=target.elements.filter((item)=>!selectedIds.includes(item.id));setSelectedIds([]);return}if(action==='group'||action==='ungroup'){const groupId=action==='group'?uid('group'):undefined;items.forEach((item)=>item.groupId=groupId);return}items.forEach((item)=>{if(action==='left')item.x=minX;if(action==='right')item.x=maxX-item.width;if(action==='top')item.y=minY;if(action==='bottom')item.y=maxY-item.height;if(action==='center-x')item.x=(minX+maxX-item.width)/2;if(action==='center-y')item.y=(minY+maxY-item.height)/2});if(action==='space-x'||action==='space-y'){const horizontal=action==='space-x';const sorted=[...items].sort((a,b)=>horizontal?a.x-b.x:a.y-b.y);const start=horizontal?minX:minY,end=horizontal?maxX:maxY,total=sorted.reduce((sum,item)=>sum+(horizontal?item.width:item.height),0),gap=(end-start-total)/(sorted.length-1);let cursor=start;for(const item of sorted){if(horizontal)item.x=cursor;else item.y=cursor;cursor+=(horizontal?item.width:item.height)+gap}}})};
  const addElement=(newElement:SlideElement)=>commit((draft)=>{draft.slides.find((item)=>item.id===slide.id)?.elements.push(newElement);setSelectedId(newElement.id)});
  const deleteElementById=(id:string)=>commit((draft)=>{const target=draft.slides.find((item)=>item.id===slide.id);if(target)target.elements=target.elements.filter((item)=>item.id!==id);setSelectedId(null)});
  const duplicateElement=(id:string)=>commit((draft)=>{const target=draft.slides.find((item)=>item.id===slide.id),source=target?.elements.find((item)=>item.id===id);if(target&&source){const copy={...structuredClone(source),id:uid(source.kind),name:`${source.name} — نسخة`,x:source.x+30,y:source.y+30};target.elements.push(copy);setSelectedId(copy.id)}});
  const reorderElement=(id:string,direction:-1|1)=>commit((draft)=>{const target=draft.slides.find((item)=>item.id===slide.id);if(!target)return;const index=target.elements.findIndex((item)=>item.id===id),next=index+direction;if(index<0||next<0||next>=target.elements.length)return;[target.elements[index],target.elements[next]]=[target.elements[next],target.elements[index]]});
  const patchProject=(patch:Partial<Project>)=>commit((draft)=>Object.assign(draft,patch));
  const applyTheme=(nextTheme:Theme)=>commit((draft)=>{const previous=getTheme(draft);draft.themeId=nextTheme.id;delete draft.customTheme;draft.slides.forEach((item)=>{if(item.background===previous.background)item.background=nextTheme.background;item.elements.forEach((el)=>{
    if(el.kind==='text'){if(el.color===previous.text)el.color=nextTheme.text;if(el.color===previous.muted)el.color=nextTheme.muted;el.fontFamily=el.fontWeight>=700?nextTheme.headingFont:nextTheme.bodyFont}
    if(el.kind==='shape'&&el.fill===previous.accent)el.fill=nextTheme.accent;
    if(['timeline','comparison','pyramid','stats'].includes(el.kind)&&'textColor' in el&&el.textColor===previous.text)el.textColor=nextTheme.text;
  })})});
  const saveTemplate=()=>{const name=prompt('اسم القالب الخاص:',slide.name);if(!name)return;commit((draft)=>draft.customTemplates.push({id:uid('template'),name,slide:structuredClone(slide),createdAt:Date.now()}));showOk('تم حفظ القالب داخل المشروع')};
  const exportTemplates=()=>{if(!project.customTemplates.length){showError('لا توجد قوالب خاصة للتصدير');return}downloadBlob('athar-templates.json',new Blob([JSON.stringify({format:'athar-templates',version:1,templates:project.customTemplates},null,2)],{type:'application/json'}));showOk('تم تصدير القوالب الخاصة')};
  const captureVersion=async()=>{try{await saveVersion(project);setVersions(await listVersions(project.id));showOk('حُفظت نسخة من المشروع في سجل النسخ')}catch(error){showError(error instanceof Error?error.message:'تعذر حفظ النسخة')}};
  const restoreVersion=async(id:string)=>{try{const saved=await loadVersion(id);if(!saved)throw new Error('النسخة غير متاحة');await saveVersion(project);window.clearTimeout(saveTimer.current);const next={...saved,id:project.id,updatedAt:Date.now()};await saveProject(next);open(next);setVersionsOpen(false);showOk('تمت استعادة النسخة، والنسخة السابقة محفوظة في السجل')}catch(error){showError(error instanceof Error?error.message:'تعذرت الاستعادة')}};
  const importTemplates=async(file:File)=>{try{const data=await readJsonFile(file);if(!data||typeof data!=='object'||!('format' in data)||data.format!=='athar-templates'||!('templates' in data)||!Array.isArray(data.templates))throw new Error('ملف القوالب غير صالح');const templates=data.templates.slice(0,100).map((item:unknown)=>{if(!item||typeof item!=='object'||!('slide' in item)||!item.slide||typeof item.slide!=='object')throw new Error('قالب غير صالح');const normalized=normalizeProject({version:2,title:'قالب',slides:[item.slide]});return {id:uid('template'),name:'name' in item&&typeof item.name==='string'?item.name.slice(0,160):'قالب مستورد',slide:normalized.slides[0],createdAt:Date.now()}});commit((draft)=>{draft.customTemplates.push(...templates)});showOk(`تم استيراد ${templates.length} قوالب`)}catch(error){showError(error instanceof Error?error.message:'تعذر استيراد القوالب')}};
  const useCustomTemplate=(id:string)=>{const template=project.customTemplates.find((item)=>item.id===id);if(template){const next=cloneSlide(template.slide);next.name=template.name;addSlide(next)}};
  const copySlide=()=>{slideClipboard=structuredClone(slide);showOk('نُسخت الشريحة؛ افتح مشروعًا آخر والصقها هناك')};
  const pasteSlide=()=>{if(!slideClipboard){showError('لا توجد شريحة منسوخة');return}addSlide(cloneSlide(slideClipboard));showOk('أُضيفت الشريحة المنسوخة')};

  useEffect(()=>{const onKey=(event:KeyboardEvent)=>{const target=event.target as HTMLElement;if(target.matches('input,textarea,select')||view!=='editor')return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();dispatch({type:event.shiftKey?'redo':'undo'});return}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='y'){event.preventDefault();dispatch({type:'redo'});return}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();void saveProject(project).then(()=>showOk('تم الحفظ محليًا'));return}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='d'){event.preventDefault();if(selectedId)duplicateElement(selectedId);else duplicateSlide(slide.id);return}
    if(event.key==='Escape'){setSelectedId(null);return}
    if(event.key==='PageUp'||event.key==='PageDown'){event.preventDefault();const index=project.slides.findIndex((item)=>item.id===slide.id);const next=Math.max(0,Math.min(project.slides.length-1,index+(event.key==='PageDown'?1:-1)));setActiveSlideId(project.slides[next].id);setSelectedId(null);return}
    if((event.key==='Delete'||event.key==='Backspace')&&selectedId){event.preventDefault();if(selectedIds.length>1)batch('delete');else deleteElementById(selectedId);return}
    if(selectedId&&event.altKey&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){event.preventDefault();const current=slide.elements.find((item)=>item.id===selectedId);if(current)patchElement(selectedId,{rotation:current.rotation+(event.key==='ArrowLeft'?-1:1)*(event.shiftKey?15:1)} as Partial<SlideElement>);return}
    if(selectedId&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();const step=event.shiftKey?10:1;const dx=event.key==='ArrowLeft'?step:event.key==='ArrowRight'?-step:0;const dy=event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0;const current=slide.elements.find((item)=>item.id===selectedId);if(current)patchElement(selectedId,{x:Math.max(-current.width+20,Math.min(1600-20,current.x+dx)),y:Math.max(-current.height+20,Math.min(900-20,current.y+dy))} as Partial<SlideElement>)}
  };window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[view,project,selectedId,selectedIds,slide,duplicateElement,duplicateSlide,deleteElementById,patchElement]);

  if(view==='dashboard')return <><Dashboard projects={summaries} loading={loading} onCreate={create} onCreateLesson={(input:LessonInput)=>{const next=createLesson(input);void saveProject(next);open(next)}} onOpenReadyLesson={()=>void openReadyLesson()} onOpen={(id)=>void openStored(id)} onDuplicate={(id)=>void loadProject(id).then((value)=>value&&duplicateStoredProject(value)).then(()=>refresh())} onDelete={(id)=>{if(confirm('هل تريد حذف المشروع من هذا الجهاز؟'))void deleteProject(id).then(refresh)}} onImport={(file)=>void importFile(file)} onBackup={()=>void backupAll()} onRestore={(file)=>void restoreAll(file)}/>{imageStatus&&<div className="import-progress" role="status">{imageStatus}</div>}{toast&&<div className={`toast ${toast.type}`}>{toast.message}</div>}</>;
  if(view==='presenter')return <Presenter initialSlideId={slide.id} project={project} theme={theme} onClose={()=>setView('editor')}/>;
  return <div className={`app-shell ${focusMode?'focus-mode':''}`}><Topbar title={project.title} saveState={saveState} canUndo={!!history.past.length} canRedo={!!history.future.length} zoom={zoom} exportBusy={exportBusy} onTitle={(title)=>patchProject({title})} onHome={()=>{if(imageJob.current){showError('انتظر اكتمال تضمين الصور قبل العودة إلى المشاريع');return}void saveProject(project).then(()=>{setView('dashboard');void refresh()}).catch(()=>showError('تعذر الحفظ. صدّر نسخة قبل مغادرة المشروع.'))}} onUndo={()=>dispatch({type:'undo'})} onRedo={()=>dispatch({type:'redo'})} onExportJson={exportJson} onExportArchive={()=>void exportArchive()} onExportHtml={exportHtml} onExportPng={()=>void runVisualExport('png')} onExportPdf={()=>void runVisualExport('pdf')} onExportPptx={()=>void runVisualExport('pptx')} onImport={()=>importInput.current?.click()} onPresent={()=>setView('presenter')} onZoom={setZoom} onMobileSidebar={()=>setMobilePanel((value)=>value==='sidebar'?null:'sidebar')} onMobileInspector={()=>setMobilePanel((value)=>value==='inspector'?null:'inspector')}/><input ref={importInput} hidden type="file" accept=".json,.athar,.atharzip,application/json" onChange={(e)=>e.target.files?.[0]&&void importFile(e.target.files[0])}/>
    <div className="editor-layout"><EditorSidebar onReplaceAsset={(source,file)=>void replaceAsset(source,file)} imageBusy={!!imageStatus} onImportImages={(sources)=>void importImages(sources)} mobileOpen={mobilePanel==='sidebar'} project={project} slide={slide} theme={theme} selectedId={selectedId} selectedIds={selectedIds} onSelectSlide={(id)=>{setActiveSlideId(id);setSelectedId(null)}} onAddSlide={addSlide} onDuplicateSlide={duplicateSlide} onDeleteSlide={removeSlide} onReorderSlide={reorderSlide} onMoveSlide={moveSlide} onCopySlide={copySlide} onPasteSlide={pasteSlide} onSelectElement={selectElement} onToggleElement={toggleElement} onAddElement={addElement} onPatchElement={patchElement} onDeleteElement={deleteElementById} onDuplicateElement={duplicateElement} onReorderElement={reorderElement} onApplyTheme={applyTheme} onSaveTemplate={saveTemplate} onUseCustomTemplate={useCustomTemplate} onExportTemplates={exportTemplates} onImportTemplates={(file)=>void importTemplates(file)} onError={showError}/>
      <main className="workspace">
        <div className="studio-tools"><button className="focus-toggle" onClick={()=>setFocusMode(!focusMode)}>{focusMode?'إنهاء التركيز':'وضع التركيز'}</button><button onClick={()=>setShowGrid(!showGrid)}>{showGrid?'إخفاء الشبكة':'إظهار الشبكة'}</button><button disabled={!element} onClick={copyStyle}>نسخ التنسيق</button><button disabled={!selectedId||!copiedStyle.current} onClick={pasteStyle}>لصق التنسيق</button><button onClick={()=>setAuditOpen(true)}>فحص العرض {issues.length?`(${issues.length})`:'✓'}</button><button onClick={()=>void captureVersion()}>حفظ نسخة</button><button onClick={()=>void listVersions(project.id).then((list)=>{setVersions(list);setVersionsOpen(true)}).catch(()=>showError('تعذر فتح سجل النسخ'))}>سجل النسخ</button></div>
        {selectedIds.length>1&&<div className="batch-toolbar"><strong>{selectedIds.length} عناصر</strong>{([['left','يمين'],['right','يسار'],['top','أعلى'],['bottom','أسفل'],['center-x','توسيط أفقي'],['center-y','توسيط عمودي'],['space-x','توزيع أفقي'],['space-y','توزيع عمودي'],['group','تجميع'],['ungroup','فك التجميع'],['delete','حذف']] as const).map(([action,label])=><button key={action} onClick={()=>batch(action)}>{label}</button>)}</div>}
        <div className="workspace-toolbar"><span><Keyboard/>Shift لتحديد عدة عناصر · اسحب لتحريك المجموعة</span></div>
        <SlideCanvas slide={slide} theme={theme} selectedId={selectedId} selectedIds={selectedIds} zoom={zoom} showGrid={showGrid} onSelect={selectElement} onToggle={toggleElement} onChange={patchElement} onChangeMany={patchMany} onImportImages={(sources,point)=>void importImages(sources,point)} onError={showError}/>
        <div className="workspace-hint" role="status"><ImagePlus/>{imageStatus||'اسحب عدة صور إلى الشريحة أو الصق صورة بـ Ctrl+V — تُضمّن الصور داخل المشروع'}</div>
      </main>
      <Inspector onPreview={()=>setView('presenter')} imageBusy={!!imageStatus} onReplaceImage={(id,file)=>void importImages([file],undefined,id)} mobileOpen={mobilePanel==='inspector'} project={project} slide={slide} element={element} theme={theme} onPatchElement={patchElement} onPatchSlide={patchSlide} onPatchProject={patchProject} onDuplicate={()=>selectedId&&duplicateElement(selectedId)} onDelete={()=>selectedId&&deleteElementById(selectedId)} onReorder={(direction)=>selectedId&&reorderElement(selectedId,direction)}/></div>
    {mobilePanel&&<button className="mobile-drawer-backdrop" aria-label="إغلاق اللوحة" onClick={()=>setMobilePanel(null)}/>} 
    {auditOpen&&<div className="audit-backdrop" onClick={()=>setAuditOpen(false)}><section className="audit-panel" onClick={(event)=>event.stopPropagation()}><div><h2>فحص العرض قبل التقديم</h2><button onClick={()=>setAuditOpen(false)}>إغلاق</button></div>{issues.length?<><p>راجع هذه الملاحظات داخل الشرائح. تقدير قص النص تقريبي ويحتاج معاينة بصرية.</p><ul>{issues.map((issue,index)=><li key={`${issue.slideId}-${index}`}><button onClick={()=>{setActiveSlideId(issue.slideId);setSelectedIds([]);setAuditOpen(false)}}><strong>{issue.slideName}</strong> — {issue.message}</button></li>)}</ul></>:<p>لم تظهر مشكلات في الفحص الآلي. راجع العرض بصرياً قبل مشاركته.</p>}</section></div>}
    {versionsOpen&&<div className="audit-backdrop" onClick={()=>setVersionsOpen(false)}><section className="audit-panel" onClick={(event)=>event.stopPropagation()}><div><h2>سجل النسخ المحفوظة</h2><button onClick={()=>setVersionsOpen(false)}>إغلاق</button></div><p>يمكنك حفظ نسخة من شريط الأدوات ثم الرجوع إليها هنا. عند الاستعادة تُحفظ الحالة الحالية أولاً.</p>{versions.length?<ul>{versions.map((item)=><li key={item.id}><button onClick={()=>void restoreVersion(item.id)}>{new Date(item.createdAt).toLocaleString('ar-SY')} — {item.title} ({item.slideCount} شرائح) · استعادة</button></li>)}</ul>:<p>لا توجد نسخ محفوظة لهذا المشروع بعد.</p>}</section></div>}
    {toast&&<div className={`toast ${toast.type}`}>{toast.message}</div>}
  </div>;
}

