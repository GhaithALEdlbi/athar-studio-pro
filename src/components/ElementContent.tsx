import {useState,type CSSProperties} from 'react';
import type {SlideElement, Theme} from '../domain/types';

const shapeClip:Record<string,string>={
  triangle:'polygon(50% 0,100% 100%,0 100%)',
  diamond:'polygon(50% 0,100% 50%,50% 100%,0 50%)',
  arrow:'polygon(0 28%,68% 28%,68% 0,100% 50%,68% 100%,68% 72%,0 72%)',
  star:'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 94%,50% 72%,21% 94%,32% 57%,2% 35%,39% 35%)',
};

export function ElementContent({element,theme}:{element:SlideElement;theme:Theme}) {
  if(element.kind==='text') return <div className="text-content" style={{color:element.color,fontSize:element.fontSize,fontWeight:element.fontWeight,fontFamily:element.fontFamily,textAlign:element.align,lineHeight:element.lineHeight,letterSpacing:element.letterSpacing,background:element.background,padding:element.padding,borderRadius:element.borderRadius,whiteSpace:'pre-wrap'}}>{element.text}</div>;
  if(element.kind==='image') return element.src?<img className={`image-content filter-${element.filter}`} src={element.src} alt={element.alt} draggable={false} style={{objectFit:element.fit,borderRadius:element.borderRadius,border:`${element.borderWidth}px solid ${element.borderColor}`,boxShadow:element.shadow?`0 ${element.shadow/2}px ${element.shadow*2}px #00000035`:'none'}}/>:<div className="image-placeholder" style={{borderRadius:element.borderRadius}}><span>اسحب صورة وأفلتها هنا</span><small>PNG · JPG · WebP · GIF</small></div>;
  if(element.kind==='shape') {
    const style:CSSProperties={background:element.fill,border:`${element.strokeWidth}px solid ${element.stroke}`,borderRadius:element.shape==='circle'?'50%':element.borderRadius,clipPath:shapeClip[element.shape]};
    if(element.shape==='line') style.height=Math.max(element.strokeWidth||4,4);
    return <div className="shape-content" style={style}/>;
  }
  if(element.kind==='timeline') return <div className={`timeline-content ${element.orientation} ${element.items.length>4?'zigzag':''}`} style={{color:element.textColor,'--timeline-rows':Math.ceil(element.items.length/Math.max(1,Math.floor(element.width/228))),'--timeline-card-height':`${Math.max(80,Math.min(145,720/Math.ceil(element.items.length/Math.max(1,Math.floor(element.width/228)))))}px`} as CSSProperties}>
    <h3>{element.title}</h3>
    <div className="timeline-track" style={{'--timeline-color':element.color} as CSSProperties}>
      {element.items.map((item,index)=><div className="timeline-item" key={item.id}>
        <div className="timeline-dot" style={{background:item.color}}>{index+1}</div>
        <strong>{item.title}</strong><span>{item.detail}</span>
      </div>)}
    </div>
  </div>;
  if(element.kind==='comparison') return <div className="comparison-content" style={{color:element.textColor}}>
    <h3>{element.title}</h3><div className="comparison-grid">
      {element.columns.map((column,index)=><section key={`${column.title}-${index}`} style={{'--column-color':column.color} as CSSProperties}>
        <div className="comparison-head"><span>{String(index+1).padStart(2,'0')}</span><div><strong>{column.title}</strong><small>{column.subtitle}</small></div></div>
        <ul>{column.items.map((item,i)=><li key={`${item}-${i}`}>{item}</li>)}</ul>
      </section>)}
    </div>
  </div>;
  if(element.kind==='pyramid') return <div className="pyramid-content" style={{color:element.textColor}}>
    <h3>{element.title}</h3><div className="pyramid-levels">
      {element.levels.map((level,index)=><div className="pyramid-level" key={level.id} style={{background:level.color,width:`${45+index*(50/Math.max(1,element.levels.length-1))}%`}}><strong>{level.label}</strong><span>{level.detail}</span></div>)}
    </div>
  </div>;
  if(element.kind==='stats') return <div className="stats-content" style={{color:element.textColor}}>
    <h3>{element.title}</h3><div className="stats-grid">{element.items.map((item)=><div key={item.id} style={{'--stat-color':item.color} as CSSProperties}><strong>{item.value}</strong><span>{item.label}</span></div>)}</div>
  </div>;
  if(element.kind==='quote') return <div className="quote-content" style={{color:element.color,borderColor:element.accent}}><span className="quote-mark" style={{color:element.accent}}>“</span><blockquote style={{fontSize:element.fontSize}}>{element.quote}</blockquote><cite>— {element.attribution}</cite></div>;
  return <QuizContent element={element}/>;
}

function QuizContent({element}:{element:Extract<SlideElement,{kind:'quiz'}>}){
  const [choice,setChoice]=useState<number|null>(null);
  return <div className="quiz-content" style={{color:element.textColor,'--quiz-accent':element.accent} as CSSProperties}>
    <span className="quiz-label">سؤال تفاعلي</span><h3>{element.question}</h3>
    <div className="quiz-options">{element.options.map((option,index)=><button type="button" key={option.id} className={choice===null?'':index===element.correctIndex?'correct':index===choice?'wrong':'dimmed'} onClick={(event)=>{event.stopPropagation();setChoice(index)}}><b>{['أ','ب','ج','د','هـ','و'][index]??index+1}</b><span>{option.text}</span></button>)}</div>
    {choice!==null&&<div className={`quiz-feedback ${choice===element.correctIndex?'success':'error'}`}><strong>{choice===element.correctIndex?'إجابة صحيحة!':'ليست الإجابة الصحيحة'}</strong><span>{choice===element.correctIndex?element.explanation:'حاول مرة أخرى أو اختر إجابة مختلفة.'}</span><button type="button" onClick={(event)=>{event.stopPropagation();setChoice(null)}}>إعادة المحاولة</button></div>}
  </div>;
}

