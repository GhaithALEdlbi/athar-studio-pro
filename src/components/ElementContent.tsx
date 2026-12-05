import {useEffect,useState,type CSSProperties} from 'react';
import type {SlideElement, Theme} from '../domain/types';
import {renderChartSvg} from '../domain/chart';
import {renderMapSvg} from '../domain/map';
import {imagePresentation} from '../domain/images';
import {textSegments} from '../domain/richText';

const shapeClip:Record<string,string>={
  triangle:'polygon(50% 0,100% 100%,0 100%)',
  diamond:'polygon(50% 0,100% 50%,50% 100%,0 50%)',
  arrow:'polygon(0 28%,68% 28%,68% 0,100% 50%,68% 100%,68% 72%,0 72%)',
  star:'polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 94%,50% 72%,21% 94%,32% 57%,2% 35%,39% 35%)',
};

export function ElementContent({element,theme,onQuizNavigate}:{element:SlideElement;theme:Theme;onQuizNavigate?:(id:string)=>void}) {
  if(element.kind==='text') return <div className="text-content" style={{color:element.color,fontSize:element.fontSize,fontWeight:element.fontWeight,fontFamily:element.fontFamily,textAlign:element.align,lineHeight:element.lineHeight,letterSpacing:element.letterSpacing,background:element.background,padding:element.padding,borderRadius:element.borderRadius,whiteSpace:'pre-wrap'}}>{textSegments(element).map((part,i)=><span key={i} style={{fontWeight:part.bold?800:undefined,color:part.color}}>{part.text}</span>)}</div>;
  if(element.kind==='image') return <ImageContent element={element}/>;
  if(element.kind==='media') return <div className="media-content">{element.mediaType==='video'?<video controls playsInline src={element.src} loop={element.loop} muted={element.muted}/>:<div className="audio-card"><strong>♫ {element.fileName||'ملف صوتي'}</strong><audio controls src={element.src} loop={element.loop} muted={element.muted}/></div>}</div>;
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
  if(element.kind==='table') return <div className="table-content" style={{gridTemplateColumns:`repeat(${element.cells[0]?.length||1},minmax(0,1fr))`,gridTemplateRows:`repeat(${element.cells.length},minmax(0,1fr))`,gap:2,background:element.borderColor}}>{element.cells.flatMap((row,r)=>row.map((cell,c)=><div key={`${r}-${c}`} style={{background:r===0&&element.header?element.headerColor:element.cellColor,color:element.textColor,fontSize:element.fontSize,fontWeight:r===0&&element.header?700:400}}>{cell}</div>))}</div>;
  if(element.kind==='chart')return <div className="chart-content" dangerouslySetInnerHTML={{__html:renderChartSvg(element)}}/>;
  if(element.kind==='map')return <div className="chart-content" dangerouslySetInnerHTML={{__html:renderMapSvg(element)}}/>;
  if(element.kind==='quiz') return <QuizContent element={element} onNavigate={onQuizNavigate}/>;
  return null;
}

function ImageContent({element}:{element:Extract<SlideElement,{kind:'image'}>}){
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[element.src]);
  if(!element.src||failed)return <div className="image-placeholder" style={{borderRadius:element.borderRadius}}><span>{failed?'تعذّر عرض الصورة — استبدلها من الخصائص':'أضف صورة من الجهاز أو الحافظة'}</span><small>PNG · JPG · WebP · GIF · AVIF · BMP</small></div>;
  return <div className="image-frame" style={{borderRadius:element.borderRadius,border:`${element.borderWidth}px solid ${element.borderColor}`,boxShadow:element.shadow?`0 ${element.shadow/2}px ${element.shadow*2}px #00000035`:'none'}}><img className={`image-content filter-${element.filter}`} src={element.src} alt={element.alt} draggable={false} onError={()=>setFailed(true)} style={{objectFit:element.fit,...imagePresentation(element)}}/></div>;
}

function QuizContent({element,onNavigate}:{element:Extract<SlideElement,{kind:'quiz'}>;onNavigate?:(id:string)=>void}){
  const mode=element.mode||'single';
  const [choice,setChoice]=useState<number|null>(null);
  const [selected,setSelected]=useState<number[]>([]);
  const [order,setOrder]=useState<number[]>(()=>element.options.map((_,i)=>i).reverse());
  const [matches,setMatches]=useState<Record<number,string>>({});
  const [answer,setAnswer]=useState('');
  const [result,setResult]=useState<boolean|null>(null);
  const [revealed,setRevealed]=useState(false);
  const [hintVisible,setHintVisible]=useState(false);
  useEffect(()=>{setChoice(null);setSelected([]);setOrder(element.options.map((_,i)=>i).reverse());setMatches({});setAnswer('');setResult(null);setRevealed(false);setHintVisible(false)},[element.id,element.mode,element.options]);
  const stop=(event:React.SyntheticEvent)=>event.stopPropagation();
  const check=()=>{if(mode==='multi'){const correct=[...(element.correctIndices||[element.correctIndex])].sort((a,b)=>a-b);setResult(JSON.stringify([...selected].sort((a,b)=>a-b))===JSON.stringify(correct))}if(mode==='order')setResult(order.every((value,index)=>value===index));if(mode==='match')setResult(element.options.every((option,index)=>matches[index]===option.match));if(mode==='fill'){const normalized=(value:string)=>value.normalize('NFKC').replace(/[\u064B-\u065F]/g,'').trim().toLowerCase();setResult(Boolean(element.answerText)&&normalized(answer)===normalized(element.answerText||''))}};
  return <div className="quiz-content" style={{color:element.textColor,'--quiz-accent':element.accent} as CSSProperties} onPointerDown={stop}>
    <span className="quiz-label">{mode==='reveal'?'اكشف الجواب':mode==='order'?'رتّب المراحل':mode==='match'?'وصّل العناصر':mode==='fill'?'أكمل الفراغ':'سؤال تفاعلي'}</span><h3>{element.question}</h3>
    {['single','true-false','multi'].includes(mode)&&<div className="quiz-options">{element.options.map((option,index)=><button type="button" key={option.id} className={mode==='multi'?(selected.includes(index)?'selected':''):choice===null?'':index===element.correctIndex?'correct':index===choice?'wrong':'dimmed'} onClick={(event)=>{event.stopPropagation();if(mode==='multi'){setSelected((current)=>current.includes(index)?current.filter((value)=>value!==index):[...current,index]);setResult(null)}else{setChoice(index);setResult(index===element.correctIndex)}}}><b>{mode==='multi'?(selected.includes(index)?'✓':'□'):['أ','ب','ج','د','هـ','و'][index]??index+1}</b><span>{option.text}</span></button>)}</div>}
    {mode==='order'&&<div className="quiz-activity-list">{order.map((index,pos)=><div key={element.options[index]?.id??pos}><span>{element.options[index]?.text}</span><button onClick={(event)=>{event.stopPropagation();if(pos===0)return;const next=[...order];[next[pos-1],next[pos]]=[next[pos],next[pos-1]];setOrder(next);setResult(null)}} disabled={pos===0}>↑</button><button onClick={(event)=>{event.stopPropagation();if(pos===order.length-1)return;const next=[...order];[next[pos+1],next[pos]]=[next[pos],next[pos+1]];setOrder(next);setResult(null)}} disabled={pos===order.length-1}>↓</button></div>)}</div>}
    {mode==='match'&&<div className="quiz-activity-list">{element.options.map((option,index)=><label key={option.id}><span>{option.text}</span><select value={matches[index]||''} onChange={(event)=>{setMatches({...matches,[index]:event.target.value});setResult(null)}}><option value="">اختر المطابقة</option>{element.options.map((candidate)=><option key={candidate.id} value={candidate.match||''}>{candidate.match}</option>)}</select></label>)}</div>}
    {mode==='fill'&&<input className="quiz-fill" value={answer} onChange={(event)=>{setAnswer(event.target.value);setResult(null)}} placeholder="اكتب الإجابة هنا" onPointerDown={stop}/>}
    {mode==='reveal'?<button className="quiz-action" onClick={(event)=>{event.stopPropagation();setRevealed(true)}}>اكشف الجواب</button>:['multi','order','match','fill'].includes(mode)&&<button className="quiz-action" onClick={(event)=>{event.stopPropagation();check()}}>تحقّق من الإجابة</button>}
    {element.hint&&<button className="quiz-action" type="button" onClick={(event)=>{event.stopPropagation();setHintVisible(!hintVisible)}}>تلميح</button>}{hintVisible&&<div className="quiz-feedback">{element.hint}</div>}
    {(result!==null||revealed)&&<div className={`quiz-feedback ${result===false?'error':'success'}`}><strong>{revealed?'الجواب':result?'إجابة صحيحة!':'حاول مرة أخرى'}</strong><span>{revealed||result?element.explanation:'راجع اختياراتك ثم أعد المحاولة.'}</span><button type="button" onClick={(event)=>{event.stopPropagation();setChoice(null);setSelected([]);setResult(null);setRevealed(false)}}>إعادة</button></div>}
    {result!==null&&onNavigate&&(result?element.correctTargetId:element.wrongTargetId)&&<button className="quiz-action" type="button" onClick={(event)=>{event.stopPropagation();onNavigate((result?element.correctTargetId:element.wrongTargetId)!)}}>انتقل إلى الشريحة المرتبطة</button>}
  </div>;
}

