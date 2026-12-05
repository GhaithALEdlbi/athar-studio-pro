import {useRef,useState} from 'react';
import {Box,ChevronDown,ChevronUp,CircleHelp,Copy,Eye,EyeOff,FilePlus2,GripVertical,ImagePlus,Layers3,LayoutTemplate,Lock,LockOpen,PanelRight,Plus,Quote,Shapes,Trash2,Type} from 'lucide-react';
import type {ImageElement,MediaElement,Project,ShapeType,Slide,SlideElement,Theme} from '../domain/types';
import {chartElement,comparisonElement,mapElement,pyramidElement,quizElement,quoteElement,shapeElement,statsElement,tableElement,textElement,timelineElement,uid} from '../domain/factories';
import {SLIDE_TEMPLATES} from '../domain/templates';
import {mediaFileToDataUrl} from '../utils/files';
import {IMAGE_ACCEPT} from '../utils/images';
import {ElementContent} from './ElementContent';

type Tab='slides'|'insert'|'templates'|'layers';

interface Props {
  mobileOpen?:boolean;
  onImportImages:(sources:Array<File|string>)=>void;imageBusy:boolean;
  onReplaceAsset:(source:string,file:File)=>void;
  project:Project;slide:Slide;theme:Theme;selectedId:string|null;selectedIds:string[];
  onSelectSlide:(id:string)=>void;onAddSlide:(slide:Slide)=>void;onDuplicateSlide:(id:string)=>void;onDeleteSlide:(id:string)=>void;onReorderSlide:(id:string,direction:-1|1)=>void;onMoveSlide:(id:string,targetId:string)=>void;onCopySlide:()=>void;onPasteSlide:()=>void;
  onSelectElement:(id:string|null)=>void;onToggleElement:(id:string)=>void;onAddElement:(element:SlideElement)=>void;onPatchElement:(id:string,patch:Partial<SlideElement>)=>void;onDeleteElement:(id:string)=>void;onDuplicateElement:(id:string)=>void;onReorderElement:(id:string,direction:-1|1)=>void;
  onApplyTheme:(theme:Theme)=>void;onSaveTemplate:()=>void;onUseCustomTemplate:(id:string)=>void;onExportTemplates:()=>void;onImportTemplates:(file:File)=>void;onError:(message:string)=>void;
}

const shapeTypes:{id:ShapeType;label:string}[]=[{id:'rectangle',label:'مستطيل'},{id:'circle',label:'دائرة'},{id:'triangle',label:'مثلث'},{id:'diamond',label:'معيّن'},{id:'line',label:'خط'},{id:'arrow',label:'سهم'},{id:'star',label:'نجمة'}];

function MiniSlide({slide,theme}:{slide:Slide;theme:Theme}){
  return <div className="mini-slide" style={{background:slide.background}}><div className="mini-slide-stage">{slide.elements.filter((item)=>!item.hidden).map((element)=><div key={element.id} style={{position:'absolute',left:element.x,top:element.y,width:element.width,height:element.height,transform:`rotate(${element.rotation}deg)`,opacity:element.opacity}}><ElementContent element={element} theme={theme}/></div>)}</div></div>;
}

export function EditorSidebar(props:Props){
  const [tab,setTab]=useState<Tab>('slides');
  const [draggedSlideId,setDraggedSlideId]=useState<string|null>(null);
  const [dragOverSlideId,setDragOverSlideId]=useState<string|null>(null);
  const imageInput=useRef<HTMLInputElement>(null);
  const [imageUrl,setImageUrl]=useState('');
  const [assetSearch,setAssetSearch]=useState('');
  const [themeSearch,setThemeSearch]=useState('');
  const mediaInput=useRef<HTMLInputElement>(null);
  const templateInput=useRef<HTMLInputElement>(null);

  const addMedia=async(file?:File)=>{if(!file)return;try{const src=await mediaFileToDataUrl(file);const mediaType:MediaElement['mediaType']=file.type.startsWith('video/')?'video':'audio';props.onAddElement({id:uid('media'),kind:'media',name:file.name,x:330,y:230,width:940,height:mediaType==='video'?530:210,rotation:0,opacity:1,locked:false,hidden:false,mediaType,src,fileName:file.name,loop:false,muted:false})}catch(error){props.onError(error instanceof Error?error.message:'تعذر إضافة الوسيط')}};
  const assets=[...new Map(props.project.slides.flatMap((slide)=>slide.elements).filter((item):item is ImageElement|MediaElement=>item.kind==='image'||item.kind==='media').filter((item)=>item.src).map((item)=>[item.src,item])).values()].slice(0,100);
  const addSpecial=(kind:'timeline'|'comparison'|'pyramid'|'stats'|'quote'|'quiz'|'table'|'chart'|'map')=>props.onAddElement(({timeline:timelineElement,comparison:comparisonElement,pyramid:pyramidElement,stats:statsElement,quote:quoteElement,quiz:quizElement,table:tableElement,chart:chartElement,map:mapElement}[kind])(props.theme));
  return <aside className={`editor-sidebar ${props.mobileOpen?'mobile-open':''}`}>
    <nav className="sidebar-tabs">
      <button className={tab==='slides'?'active':''} onClick={()=>setTab('slides')}><PanelRight/>الشرائح</button>
      <button className={tab==='insert'?'active':''} onClick={()=>setTab('insert')}><Plus/>إضافة</button>
      <button className={tab==='templates'?'active':''} onClick={()=>setTab('templates')}><LayoutTemplate/>قوالب</button>
      <button className={tab==='layers'?'active':''} onClick={()=>setTab('layers')}><Layers3/>طبقات</button>
    </nav>
    <div className="sidebar-content">
      {tab==='slides'&&<>
        <div className="panel-heading"><div><small>{props.project.slides.length} شريحة</small><h2>شرائح العرض</h2></div><button className="icon-button" onClick={()=>props.onAddSlide(SLIDE_TEMPLATES[0].create(props.theme))} title="شريحة جديدة"><FilePlus2/></button></div>
        <div className="slide-clipboard-actions"><button onClick={props.onCopySlide}>نسخ الشريحة</button><button onClick={props.onPasteSlide}>لصق شريحة</button></div>
        <div className="slides-list">{props.project.slides.map((slide,index)=><article key={slide.id} className={`slide-row ${props.slide.id===slide.id?'active':''} ${dragOverSlideId===slide.id&&draggedSlideId!==slide.id?'drop-target':''}`} onClick={()=>props.onSelectSlide(slide.id)} onDragOver={(event)=>{event.preventDefault();setDragOverSlideId(slide.id)}} onDragLeave={()=>setDragOverSlideId((value)=>value===slide.id?null:value)} onDrop={(event)=>{event.preventDefault();event.stopPropagation();if(draggedSlideId&&draggedSlideId!==slide.id)props.onMoveSlide(draggedSlideId,slide.id);setDraggedSlideId(null);setDragOverSlideId(null)}}>
          <span className="slide-drag-handle" draggable title="اسحب لترتيب الشريحة" onDragStart={(event)=>{event.stopPropagation();event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',slide.id);setDraggedSlideId(slide.id)}} onDragEnd={()=>{setDraggedSlideId(null);setDragOverSlideId(null)}}><GripVertical/></span><span className="slide-number">{String(index+1).padStart(2,'0')}</span><MiniSlide slide={slide} theme={props.theme}/><div className="slide-row-meta"><strong>{slide.name}</strong><span>{slide.elements.length} عناصر</span></div>
          <div className="slide-row-actions"><button onClick={(e)=>{e.stopPropagation();props.onReorderSlide(slide.id,-1)}} disabled={!index}><ChevronUp/></button><button onClick={(e)=>{e.stopPropagation();props.onReorderSlide(slide.id,1)}} disabled={index===props.project.slides.length-1}><ChevronDown/></button><button onClick={(e)=>{e.stopPropagation();props.onDuplicateSlide(slide.id)}}><Copy/></button><button onClick={(e)=>{e.stopPropagation();props.onDeleteSlide(slide.id)}} disabled={props.project.slides.length===1}><Trash2/></button></div>
        </article>)}</div>
      </>}
      {tab==='insert'&&<>
        <div className="panel-heading"><div><small>مكتبة العناصر</small><h2>أضف إلى الشريحة</h2></div></div>
        <section className="insert-section"><h3>أساسي</h3><div className="insert-grid">
          <button onClick={()=>props.onAddElement(textElement(props.theme))}><Type/><span>نص</span></button>
          <button disabled={props.imageBusy} onClick={()=>imageInput.current?.click()}><ImagePlus/><span>صور من الجهاز</span></button>
          <button onClick={()=>mediaInput.current?.click()}><span className="insert-symbol">▶</span><span>صوت/فيديو</span></button>
          <button onClick={()=>addSpecial('quote')}><Quote/><span>اقتباس</span></button>
          <button onClick={()=>props.onAddElement(shapeElement(props.theme))}><Box/><span>شكل</span></button>
        </div><input ref={imageInput} hidden type="file" multiple accept={IMAGE_ACCEPT} onChange={(e)=>{props.onImportImages(Array.from(e.target.files||[]));e.target.value=''}}/><input ref={mediaInput} hidden type="file" accept="audio/mpeg,audio/ogg,audio/wav,video/mp4,video/webm" onChange={(e)=>{void addMedia(e.target.files?.[0]);e.target.value=''}}/></section>
        <section className="insert-section image-import-section"><h3>صورة من رابط</h3><form onSubmit={(event)=>{event.preventDefault();if(imageUrl.trim())props.onImportImages([imageUrl.trim()])}}><input aria-label="رابط الصورة المباشر" type="url" required dir="ltr" value={imageUrl} onChange={(event)=>setImageUrl(event.target.value)} placeholder="https://…/image.jpg"/><button className="wide-action" disabled={props.imageBusy||!imageUrl.trim()} type="submit">استيراد وتضمين الصورة</button></form><p className="section-help">تُحفظ الصورة داخل المشروع. يمكنك أيضاً لصق صورة بـ Ctrl+V أو إسقاط عدة صور. إذا منع الموقع التنزيل المباشر، احفظ الصورة على جهازك أولاً.</p></section>
        <section className="insert-section"><h3>مخططات ذكية</h3><div className="insert-grid special">
          <button onClick={()=>addSpecial('timeline')}><span className="insert-symbol">↝</span><span>خط زمني</span></button>
          <button onClick={()=>addSpecial('comparison')}><span className="insert-symbol">⇄</span><span>مقارنة</span></button>
          <button onClick={()=>addSpecial('pyramid')}><span className="insert-symbol">△</span><span>هرم</span></button>
          <button onClick={()=>addSpecial('stats')}><span className="insert-symbol">↗</span><span>إحصائيات</span></button>
          <button onClick={()=>addSpecial('table')}><span className="insert-symbol">▦</span><span>جدول</span></button>
          <button onClick={()=>addSpecial('chart')}><span className="insert-symbol">▥</span><span>مخطط بيانات</span></button>
          <button onClick={()=>addSpecial('map')}><span className="insert-symbol">◉</span><span>خريطة/شجرة</span></button>
          <button onClick={()=>addSpecial('quiz')}><CircleHelp/><span>سؤال تفاعلي</span></button>
        </div></section>
        <section className="insert-section"><h3>أشكال هندسية</h3><div className="shape-grid">{shapeTypes.map((shape)=><button key={shape.id} onClick={()=>props.onAddElement(shapeElement(props.theme,shape.id))}><span className={`shape-icon ${shape.id}`}></span>{shape.label}</button>)}</div></section>
        {!!assets.length&&<section className="insert-section"><h3>مكتبة ملفات هذا المشروع</h3><input aria-label="بحث في مكتبة الملفات" placeholder="ابحث باسم الصورة أو الوسيط" value={assetSearch} onChange={(event)=>setAssetSearch(event.target.value)}/><p className="section-help">تظهر الملفات المستخدمة في الشرائح فقط. عند حذف آخر استخدام تختفي تلقائياً؛ اضغط اسم الشريحة للانتقال إليها.</p><div className="asset-list">{assets.filter((asset)=>asset.name.toLocaleLowerCase().includes(assetSearch.toLocaleLowerCase())).map((asset)=><div key={asset.id}><button title={asset.name} onClick={()=>props.onAddElement({...structuredClone(asset),id:uid(asset.kind),x:300,y:230,locked:false,hidden:false})}>{asset.kind==='image'?<img src={asset.src} alt=""/>:<span>▶</span>}<small>{asset.name}</small></button>{asset.kind==='image'&&<label className="wide-action">استبدال في المشروع<input type="file" accept={IMAGE_ACCEPT} disabled={props.imageBusy} onChange={(event)=>{const file=event.target.files?.[0];if(file)props.onReplaceAsset(asset.src,file);event.target.value=''}}/></label>}{props.project.slides.filter((slide)=>slide.backgroundImage===asset.src||slide.elements.some((item)=>(item.kind==='image'||item.kind==='media')&&item.src===asset.src)).map((slide)=><button key={slide.id} onClick={()=>props.onSelectSlide(slide.id)}>{slide.name}</button>)}</div>)}</div></section>}
        <div className="drop-tip"><ImagePlus/><div><strong>السحب والإفلات</strong><span>يمكنك سحب أي صورة من جهازك وإفلاتها مباشرة داخل الشريحة.</span></div></div>
      </>}
      {tab==='templates'&&<>
        <div className="panel-heading"><div><small>ابدأ أسرع</small><h2>قوالب الشرائح</h2></div></div>
        <div className="template-list">{SLIDE_TEMPLATES.map((template)=><button key={template.id} onClick={()=>props.onAddSlide(template.create(props.theme))}><span className="template-preview"><Shapes/></span><strong>{template.name}</strong><small>{template.category}</small></button>)}</div>
        <button className="wide-action" onClick={props.onSaveTemplate}><LayoutTemplate/>حفظ الشريحة كقالب خاص</button>
        <button className="wide-action" onClick={props.onExportTemplates}><LayoutTemplate/>تصدير قوالبي</button><button className="wide-action" onClick={()=>templateInput.current?.click()}><LayoutTemplate/>استيراد قوالب</button><input ref={templateInput} hidden type="file" accept=".json,application/json" onChange={(e)=>{const file=e.target.files?.[0];if(file)props.onImportTemplates(file);e.target.value=''}}/>
        {!!props.project.customTemplates.length&&<section className="custom-templates"><h3>قوالبي</h3>{props.project.customTemplates.map((template)=><button key={template.id} onClick={()=>props.onUseCustomTemplate(template.id)}>{template.name}</button>)}</section>}
        <div className="panel-heading theme-heading"><div><small>الهوية البصرية</small><h2>تصاميم جاهزة</h2></div></div>
        <input aria-label="بحث في التصاميم" placeholder="ابحث عن تصميم" value={themeSearch} onChange={(event)=>setThemeSearch(event.target.value)}/><div className="theme-list">{(awaitThemes()).filter((theme)=>(theme.name+' '+theme.description).includes(themeSearch.trim())).map((theme)=><button key={theme.id} className={props.project.themeId===theme.id&&!props.project.customTheme?'active':''} onClick={()=>props.onApplyTheme(theme)}><span className="theme-swatch" style={{background:theme.background}}><i style={{background:theme.accent}}/><i style={{background:theme.accent2}}/></span><span><strong>{theme.name}</strong><small>{theme.description}</small></span></button>)}</div>
      </>}
      {tab==='layers'&&<>
        <div className="panel-heading"><div><small>{props.slide.elements.length} عناصر</small><h2>طبقات الشريحة</h2></div></div>
        <div className="layers-list">{[...props.slide.elements].reverse().map((element,reverseIndex)=>{
          const index=props.slide.elements.length-1-reverseIndex;
          return <div key={element.id} className={props.selectedIds.includes(element.id)?'active':''} onClick={(event)=>event.shiftKey?props.onToggleElement(element.id):props.onSelectElement(element.id)}><span className="layer-kind">{element.kind==='text'?<Type/>:element.kind==='image'?<ImagePlus/>:element.kind==='shape'?<Shapes/>:<LayoutTemplate/>}</span><strong>{element.name}</strong><button onClick={(e)=>{e.stopPropagation();props.onPatchElement(element.id,{hidden:!element.hidden} as Partial<SlideElement>)}}>{element.hidden?<EyeOff/>:<Eye/>}</button><button onClick={(e)=>{e.stopPropagation();props.onPatchElement(element.id,{locked:!element.locked} as Partial<SlideElement>)}}>{element.locked?<Lock/>:<LockOpen/>}</button><button onClick={(e)=>{e.stopPropagation();props.onReorderElement(element.id,1)}} disabled={index===props.slide.elements.length-1}><ChevronUp/></button><button onClick={(e)=>{e.stopPropagation();props.onReorderElement(element.id,-1)}} disabled={!index}><ChevronDown/></button></div>;
        })}</div>
        {props.selectedId&&<div className="layer-footer"><button onClick={()=>props.onDuplicateElement(props.selectedId!)}><Copy/>نسخ</button><button className="danger" onClick={()=>props.onDeleteElement(props.selectedId!)}><Trash2/>حذف</button></div>}
      </>}
    </div>
  </aside>;
}

import {THEMES} from '../domain/factories';
const awaitThemes=()=>THEMES;

