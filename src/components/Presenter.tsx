import {useEffect,useState} from 'react';
import {ChevronLeft,ChevronRight,List,Maximize,Minimize,NotebookPen,X} from 'lucide-react';
import type {Project,Theme} from '../domain/types';
import {ElementContent} from './ElementContent';

export function Presenter({project,theme,onClose}:{project:Project;theme:Theme;onClose:()=>void}){
  const [index,setIndex]=useState(0);const [notes,setNotes]=useState(false);const [toc,setToc]=useState(false);const [full,setFull]=useState(false);const [scale,setScale]=useState(.75);
  const go=(next:number)=>setIndex(Math.max(0,Math.min(project.slides.length-1,next)));
  useEffect(()=>{const key=(event:KeyboardEvent)=>{if(event.key==='ArrowLeft'||event.key===' '){event.preventDefault();go(index+1)}if(event.key==='ArrowRight')go(index-1);if(event.key.toLowerCase()==='n')setNotes((v)=>!v);if(event.key.toLowerCase()==='o')setToc((v)=>!v);if(event.key==='Escape')onClose();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[index,onClose]);
  useEffect(()=>{const resize=()=>setScale(Math.min((window.innerWidth-32)/1600,(window.innerHeight-145)/900));resize();window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[]);
  const slide=project.slides[index];return <div className="presenter">
    <header><span>أَثَر · {project.title}</span><div><button onClick={()=>setToc(!toc)}><List/>الفهرس</button><button onClick={()=>setNotes(!notes)}><NotebookPen/>الملاحظات</button><button onClick={()=>{if(!document.fullscreenElement){void document.documentElement.requestFullscreen();setFull(true)}else{void document.exitFullscreen();setFull(false)}}}>{full?<Minimize/>:<Maximize/>}</button><button onClick={onClose}><X/></button></div></header>
    <main><div className="presentation-scale" style={{width:1600*scale,height:900*scale}}><div className={`presentation-slide transition-${slide.transition}`} style={{background:slide.backgroundImage?`url(${slide.backgroundImage}) center/cover`:slide.background,transform:`scale(${scale})`}}>{slide.elements.filter((item)=>!item.hidden).map((element)=><div key={element.id} className="presentation-element" style={{left:element.x,top:element.y,width:element.width,height:element.height,transform:`rotate(${element.rotation}deg)`,opacity:element.opacity,zIndex:slide.elements.indexOf(element)+1}}><ElementContent element={element} theme={theme}/></div>)}</div></div></main>
    <footer><button onClick={()=>go(index-1)} disabled={!index}><ChevronRight/></button><span>{index+1} / {project.slides.length}</span><div className="progress"><i style={{width:`${(index+1)/project.slides.length*100}%`,background:theme.accent}}/></div><button onClick={()=>go(index+1)} disabled={index===project.slides.length-1}><ChevronLeft/></button></footer>
    {notes&&<aside className="presenter-notes"><strong>ملاحظات المحاضر</strong><p>{slide.notes||'لا توجد ملاحظات لهذه الشريحة.'}</p></aside>}
    {toc&&<aside className="presenter-toc"><strong>الشرائح</strong>{project.slides.map((item,i)=><button className={i===index?'active':''} key={item.id} onClick={()=>{go(i);setToc(false)}}><span>{String(i+1).padStart(2,'0')}</span>{item.name}</button>)}</aside>}
  </div>
}

