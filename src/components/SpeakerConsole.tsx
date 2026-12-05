import {useEffect,useRef,useState} from 'react';
import type {Slide,Theme} from '../domain/types';
import {ElementContent} from './ElementContent';

export interface SpeakerState {title:string;index:number;total:number;notes:string;next:Slide|null;theme:Theme;seconds:number;running:boolean}

export function SpeakerConsole(){
  const [state,setState]=useState<SpeakerState|null>(null);
  const preview=useRef<HTMLDivElement>(null),[scale,setScale]=useState(.25);
  useEffect(()=>{
    const receive=(event:MessageEvent)=>{if(window.opener&&event.source===window.opener&&event.data?.type==='athar-speaker-state')setState(event.data.state)};
    window.addEventListener('message',receive);
    window.opener?.postMessage({type:'athar-speaker-ready'},'*');
    return()=>window.removeEventListener('message',receive);
  },[]);
  useEffect(()=>{const node=preview.current;if(!node)return;const resize=()=>setScale(node.clientWidth/1600);resize();if(typeof ResizeObserver==='undefined')return;const observer=new ResizeObserver(resize);observer.observe(node);return()=>observer.disconnect()},[state?.next]);
  const send=(action:string)=>window.opener?.postMessage({type:'athar-speaker-action',action},'*');
  if(!state)return <main className="speaker-console" dir="rtl"><h1>نافذة المحاضر</h1><p>بانتظار الاتصال بالعرض. افتح هذه النافذة من وضع التقديم.</p></main>;
  return <main className="speaker-console" dir="rtl"><h1>{state.title}</h1><div className="speaker-toolbar"><strong>الشريحة {state.index+1} / {state.total}</strong><strong>⏱ {String(Math.floor(state.seconds/60)).padStart(2,'0')}:{String(state.seconds%60).padStart(2,'0')}</strong><button onClick={()=>send('timer')}>{state.running?'إيقاف المؤقت':'بدء المؤقت'}</button><button onClick={()=>send('previous')}>السابق</button><button onClick={()=>send('next')}>التالي</button><button onClick={()=>send('black')}>الشاشة السوداء</button></div><div className="speaker-grid"><section><h2>ملاحظات المحاضر</h2><p>{state.notes||'لا توجد ملاحظات لهذه الشريحة.'}</p></section><section><h2>الشريحة التالية</h2>{state.next?<><strong>{state.next.name}</strong><div className="speaker-preview" ref={preview}><div className="speaker-preview-stage" style={{background:state.next.background,transform:`scale(${scale})`}}>{state.next.backgroundImage&&<img className="speaker-background" src={state.next.backgroundImage} alt=""/>}{state.next.elements.filter((item)=>!item.hidden).map((element)=><div key={element.id} style={{position:'absolute',left:element.x,top:element.y,width:element.width,height:element.height,transform:`rotate(${element.rotation}deg)`,opacity:element.opacity}}><ElementContent element={element} theme={state.theme}/></div>)}</div></div></>:<p>نهاية العرض</p>}</section></div></main>;
}
