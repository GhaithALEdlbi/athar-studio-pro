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
import {normalizeProject} from './domain/migrate';
import {moveById} from './domain/operations';
import type {ImageElement,Project,Slide,SlideElement,StoredProjectSummary,Theme} from './domain/types';
import {buildStandaloneHtml} from './export/standalone';
import {deleteProject,duplicateStoredProject,exportAllProjects,listProjects,loadProject,saveProject} from './storage/projects';
import {cleanFileName,downloadBlob,readJsonFile} from './utils/files';

type View='dashboard'|'editor'|'presenter';
type SaveState='saved'|'saving'|'error';

export default function App(){
  const [view,setView]=useState<View>('dashboard');
  const [history,dispatch]=useReducer(historyReducer,{past:[],present:createProject(),future:[]});
  const [summaries,setSummaries]=useState<StoredProjectSummary[]>([]);
  const [loading,setLoading]=useState(true);
  const [activeSlideId,setActiveSlideId]=useState(history.present.slides[0].id);
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [zoom,setZoom]=useState(70);
  const [saveState,setSaveState]=useState<SaveState>('saved');
  const [mobilePanel,setMobilePanel]=useState<'sidebar'|'inspector'|null>(null);
  const [toast,setToast]=useState<{message:string;type:'ok'|'error'}|null>(null);
  const importInput=useRef<HTMLInputElement>(null);
  const saveTimer=useRef<number|undefined>(undefined);
  const project=history.present;
  const slide=project.slides.find((item)=>item.id===activeSlideId)??project.slides[0];
  const element=slide?.elements.find((item)=>item.id===selectedId)??null;
  const theme=useMemo(()=>getTheme(project),[project]);

  const refresh=useCallback(async()=>{setLoading(true);setSummaries(await listProjects());setLoading(false)},[]);
  useEffect(()=>{void refresh()},[refresh]);
  useEffect(()=>{if(!toast)return;const id=window.setTimeout(()=>setToast(null),3200);return()=>clearTimeout(id)},[toast]);
  useEffect(()=>{
    if(view==='dashboard')return;
    setSaveState('saving');window.clearTimeout(saveTimer.current);saveTimer.current=window.setTimeout(()=>{
      void saveProject(project).then(()=>{setSaveState('saved');void refresh()}).catch(()=>setSaveState('error'));
    },650);return()=>window.clearTimeout(saveTimer.current);
  },[project,view,refresh]);

  const commit=useCallback((mutate:(draft:Project)=>void)=>{
    const next=structuredClone(project);mutate(next);next.updatedAt=Date.now();dispatch({type:'commit',project:next});
  },[project]);
  const showError=(message:string)=>setToast({message,type:'error'});
  const showOk=(message:string)=>setToast({message,type:'ok'});
  const open=(next:Project)=>{dispatch({type:'reset',project:next});setActiveSlideId(next.slides[0].id);setSelectedId(null);setView('editor')};
  const openStored=async(id:string)=>{const next=await loadProject(id);if(next)open(next);else showError('تعذر فتح المشروع')};
  const create=(themeId:string)=>{const selected=THEMES.find((item)=>item.id===themeId)??THEMES[0];const next=createProject('عرض جديد',selected);void saveProject(next);open(next)};
  const importFile=async(file:File)=>{try{const next=normalizeProject(await readJsonFile(file));next.id=uid('project');next.title=next.title||file.name.replace(/\.[^.]+$/,'');await saveProject(next);open(next);showOk('تم استيراد المشروع بنجاح')}catch(error){showError(error instanceof Error?error.message:'تعذر استيراد المشروع')}};
  const exportJson=()=>{downloadBlob(`${cleanFileName(project.title)}.athar.json`,new Blob([JSON.stringify(project,null,2)],{type:'application/json;charset=utf-8'}));showOk('تم حفظ نسخة قابلة للتعديل')};
  const exportHtml=()=>{downloadBlob(`${cleanFileName(project.title)}.html`,new Blob([buildStandaloneHtml(project,theme)],{type:'text/html;charset=utf-8'}));showOk('تم تصدير عرض مستقل يعمل دون إنترنت')};
  const backupAll=async()=>{try{const projects=await exportAllProjects();downloadBlob('athar-backup.json',new Blob([JSON.stringify({format:'athar-backup',version:1,projects},null,2)],{type:'application/json'}));showOk(`تم تصدير ${projects.length} مشاريع`)}catch(error){showError(error instanceof Error?error.message:'تعذر إنشاء النسخة الاحتياطية')}};
  const restoreAll=async(file:File)=>{let restored=0;try{const data=await readJsonFile(file);if(!data||typeof data!=='object'||!('format' in data)||data.format!=='athar-backup'||!('projects' in data)||!Array.isArray(data.projects)||data.projects.some((item:unknown)=>!item||typeof item!=='object'||!('slides' in item)||!Array.isArray(item.slides)))throw new Error('ملف النسخة الاحتياطية غير صالح');const projects=data.projects.map((raw:unknown)=>{const copy=normalizeProject(raw);copy.id=uid('project');copy.title=`${copy.title} — مستعادة`;return copy});for(const item of projects){await saveProject(item);restored++}await refresh();showOk(`تمت استعادة ${projects.length} مشاريع كنسخ جديدة`)}catch(error){await refresh();showError(`تعذرت الاستعادة بعد ${restored} مشاريع: ${error instanceof Error?error.message:'خطأ غير معروف'}`)}};

  const patchSlide=(patch:Partial<Slide>)=>commit((draft)=>{const target=draft.slides.find((item)=>item.id===slide.id);if(target)Object.assign(target,patch)});
  const addSlide=(newSlide:Slide)=>commit((draft)=>{draft.slides.push(newSlide);setActiveSlideId(newSlide.id);setSelectedId(null)});
  const duplicateSlide=(id:string)=>commit((draft)=>{const index=draft.slides.findIndex((item)=>item.id===id);if(index>=0){const copy=cloneSlide(draft.slides[index]);draft.slides.splice(index+1,0,copy);setActiveSlideId(copy.id)}});
  const removeSlide=(id:string)=>commit((draft)=>{if(draft.slides.length===1)return;const index=draft.slides.findIndex((item)=>item.id===id);draft.slides.splice(index,1);setActiveSlideId(draft.slides[Math.max(0,index-1)].id);setSelectedId(null)});
  const reorderSlide=(id:string,direction:-1|1)=>commit((draft)=>{const index=draft.slides.findIndex((item)=>item.id===id),next=index+direction;if(index<0||next<0||next>=draft.slides.length)return;[draft.slides[index],draft.slides[next]]=[draft.slides[next],draft.slides[index]]});
  const moveSlide=(id:string,targetId:string)=>commit((draft)=>{draft.slides=moveById(draft.slides,id,targetId)});
  const patchElement=(id:string,patch:Partial<SlideElement>)=>commit((draft)=>{const target=draft.slides.find((item)=>item.id===slide.id)?.elements.find((item)=>item.id===id);if(target)Object.assign(target,patch)});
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
  const useCustomTemplate=(id:string)=>{const template=project.customTemplates.find((item)=>item.id===id);if(template){const next=cloneSlide(template.slide);next.name=template.name;addSlide(next)}};

  useEffect(()=>{const onKey=(event:KeyboardEvent)=>{const target=event.target as HTMLElement;if(target.matches('input,textarea,select')||view!=='editor')return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();dispatch({type:event.shiftKey?'redo':'undo'});return}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='y'){event.preventDefault();dispatch({type:'redo'});return}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();void saveProject(project).then(()=>showOk('تم الحفظ محليًا'));return}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='d'){event.preventDefault();if(selectedId)duplicateElement(selectedId);else duplicateSlide(slide.id);return}
    if(event.key==='Escape'){setSelectedId(null);return}
    if(event.key==='PageUp'||event.key==='PageDown'){event.preventDefault();const index=project.slides.findIndex((item)=>item.id===slide.id);const next=Math.max(0,Math.min(project.slides.length-1,index+(event.key==='PageDown'?1:-1)));setActiveSlideId(project.slides[next].id);setSelectedId(null);return}
    if((event.key==='Delete'||event.key==='Backspace')&&selectedId){event.preventDefault();deleteElementById(selectedId);return}
    if(selectedId&&event.altKey&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){event.preventDefault();const current=slide.elements.find((item)=>item.id===selectedId);if(current)patchElement(selectedId,{rotation:current.rotation+(event.key==='ArrowLeft'?-1:1)*(event.shiftKey?15:1)} as Partial<SlideElement>);return}
    if(selectedId&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();const step=event.shiftKey?10:1;const dx=event.key==='ArrowLeft'?step:event.key==='ArrowRight'?-step:0;const dy=event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0;const current=slide.elements.find((item)=>item.id===selectedId);if(current)patchElement(selectedId,{x:Math.max(-current.width+20,Math.min(1600-20,current.x+dx)),y:Math.max(-current.height+20,Math.min(900-20,current.y+dy))} as Partial<SlideElement>)}
  };window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[view,project,selectedId,slide,duplicateElement,duplicateSlide,deleteElementById,patchElement]);

  if(view==='dashboard')return <><Dashboard projects={summaries} loading={loading} onCreate={create} onOpen={(id)=>void openStored(id)} onDuplicate={(id)=>void loadProject(id).then((value)=>value&&duplicateStoredProject(value)).then(()=>refresh())} onDelete={(id)=>{if(confirm('هل تريد حذف المشروع من هذا الجهاز؟'))void deleteProject(id).then(refresh)}} onImport={(file)=>void importFile(file)} onBackup={()=>void backupAll()} onRestore={(file)=>void restoreAll(file)}/>{toast&&<div className={`toast ${toast.type}`}>{toast.message}</div>}</>;
  if(view==='presenter')return <Presenter project={project} theme={theme} onClose={()=>setView('editor')}/>;
  return <div className="app-shell"><Topbar title={project.title} saveState={saveState} canUndo={!!history.past.length} canRedo={!!history.future.length} zoom={zoom} onTitle={(title)=>patchProject({title})} onHome={()=>{void saveProject(project).then(()=>{setView('dashboard');void refresh()}).catch(()=>showError('تعذر الحفظ. صدّر نسخة قبل مغادرة المشروع.'))}} onUndo={()=>dispatch({type:'undo'})} onRedo={()=>dispatch({type:'redo'})} onExportJson={exportJson} onExportHtml={exportHtml} onImport={()=>importInput.current?.click()} onPresent={()=>setView('presenter')} onZoom={setZoom} onMobileSidebar={()=>setMobilePanel((value)=>value==='sidebar'?null:'sidebar')} onMobileInspector={()=>setMobilePanel((value)=>value==='inspector'?null:'inspector')}/><input ref={importInput} hidden type="file" accept=".json,.athar,application/json" onChange={(e)=>e.target.files?.[0]&&void importFile(e.target.files[0])}/>
    <div className="editor-layout"><EditorSidebar mobileOpen={mobilePanel==='sidebar'} project={project} slide={slide} theme={theme} selectedId={selectedId} onSelectSlide={(id)=>{setActiveSlideId(id);setSelectedId(null)}} onAddSlide={addSlide} onDuplicateSlide={duplicateSlide} onDeleteSlide={removeSlide} onReorderSlide={reorderSlide} onMoveSlide={moveSlide} onSelectElement={setSelectedId} onAddElement={addElement} onPatchElement={patchElement} onDeleteElement={deleteElementById} onDuplicateElement={duplicateElement} onReorderElement={reorderElement} onApplyTheme={applyTheme} onSaveTemplate={saveTemplate} onUseCustomTemplate={useCustomTemplate} onError={showError}/>
      <main className="workspace"><div className="workspace-toolbar"><span><Keyboard/>اسحب العناصر والشرائح · نقرتان لإعادة القيم · Esc لإلغاء التحديد</span><div><button onClick={()=>setZoom(Math.max(30,zoom-10))}><Minus/></button><strong>{zoom}%</strong><button onClick={()=>setZoom(Math.min(140,zoom+10))}><Plus/></button></div></div><SlideCanvas slide={slide} theme={theme} selectedId={selectedId} zoom={zoom} onSelect={setSelectedId} onChange={patchElement} onAddImage={addElement as (element:ImageElement)=>void} onError={showError}/><div className="workspace-hint"><ImagePlus/>اسحب صورة من جهازك وأفلتها في أي مكان داخل الشريحة</div></main>
      <Inspector mobileOpen={mobilePanel==='inspector'} project={project} slide={slide} element={element} theme={theme} onPatchElement={patchElement} onPatchSlide={patchSlide} onPatchProject={patchProject} onDuplicate={()=>selectedId&&duplicateElement(selectedId)} onDelete={()=>selectedId&&deleteElementById(selectedId)} onReorder={(direction)=>selectedId&&reorderElement(selectedId,direction)}/></div>
    {mobilePanel&&<button className="mobile-drawer-backdrop" aria-label="إغلاق اللوحة" onClick={()=>setMobilePanel(null)}/>} 
    {toast&&<div className={`toast ${toast.type}`}>{toast.message}</div>}
  </div>;
}

