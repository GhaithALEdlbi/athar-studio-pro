import {useEffect,useState} from 'react';
import type {ImageElement} from '../domain/types';
import {imageAdjustmentDefaults,imagePlacement,imagePresentation} from '../domain/images';
import {IMAGE_ACCEPT} from '../utils/images';

interface Props {element:ImageElement;patch:(value:Partial<ImageElement>)=>void;onReplace:(file:File)=>void;busy:boolean}
export function ImageInspector({element,patch,onReplace,busy}:Props){
  const [dimensions,setDimensions]=useState({width:element.naturalWidth||0,height:element.naturalHeight||0});
  useEffect(()=>setDimensions({width:element.naturalWidth||0,height:element.naturalHeight||0}),[element.id,element.src,element.naturalWidth,element.naturalHeight]);
  const frame=(ratio:number)=>{
    const width=Math.min(element.width,1400,800*ratio),height=width/ratio;
    patch({width,height,x:Math.max(0,Math.min(1600-width,element.x+(element.width-width)/2)),y:Math.max(0,Math.min(900-height,element.y+(element.height-height)/2)),fit:'cover'});
  };
  return <section className="image-inspector"><h3>الصورة</h3>
    <div className="image-preview" style={{width:Math.min(240,190*element.width/element.height),maxWidth:'100%',margin:'0 auto',aspectRatio:`${element.width}/${element.height}`}}><img src={element.src} alt={element.alt} onLoad={(event)=>setDimensions({width:event.currentTarget.naturalWidth,height:event.currentTarget.naturalHeight})} style={{objectFit:element.fit,...imagePresentation(element)}}/></div>
    <p className="image-details">{element.src.startsWith('data:image/')?'✓ مضمّنة داخل المشروع':'الصورة غير مضمّنة'}{dimensions.width>0&&` · ${dimensions.width} × ${dimensions.height}`}</p>
    <label className="inspector-field"><span>استبدال الصورة مع الحفاظ على الإطار</span><input disabled={busy||element.locked} type="file" accept={IMAGE_ACCEPT} onChange={(event)=>{const file=event.target.files?.[0];if(file)onReplace(file);event.target.value=''}}/></label>
    <label className="inspector-field"><span>وصف الصورة</span><input value={element.alt} onChange={(event)=>patch({alt:event.target.value})}/></label>
    <label className="image-ratio-lock"><input type="checkbox" checked={element.lockAspectRatio!==false} onChange={(event)=>patch({lockAspectRatio:event.target.checked})}/> الحفاظ على نسبة الإطار عند تغيير الحجم</label>
    <label className="inspector-field"><span>طريقة الملاءمة</span><select value={element.fit} onChange={(event)=>patch({fit:event.target.value as ImageElement['fit']})}><option value="contain">إظهار الصورة كاملة</option><option value="cover">ملء الإطار وقصّ الزائد</option><option value="fill">تمديد إلى الإطار</option></select></label>
    <div className="image-actions"><button onClick={()=>frame(1)}>مربع</button><button onClick={()=>frame(16/9)}>عريض 16:9</button><button onClick={()=>frame(4/5)}>عمودي 4:5</button><button disabled={!dimensions.width} onClick={()=>patch({...imagePlacement(dimensions.width,dimensions.height,{x:element.x+element.width/2,y:element.y+element.height/2}),fit:'contain',...imageAdjustmentDefaults})}>نسبة الصورة الأصلية</button><button onClick={()=>patch({x:0,y:0,width:1600,height:900,fit:'cover',...imageAdjustmentDefaults})}>ملء الشريحة</button></div>
    <label className="inspector-field"><span>موضع القصّ الأفقي · {Math.round(element.positionX??50)}%</span><input aria-label="موضع القص الأفقي" dir="ltr" type="range" min="0" max="100" value={element.positionX??50} onDoubleClick={()=>patch({positionX:50})} onChange={(event)=>patch({positionX:Number(event.target.value)})}/></label>
    <label className="inspector-field"><span>موضع القصّ العمودي · {Math.round(element.positionY??50)}%</span><input aria-label="موضع القص العمودي" dir="ltr" type="range" min="0" max="100" value={element.positionY??50} onDoubleClick={()=>patch({positionY:50})} onChange={(event)=>patch({positionY:Number(event.target.value)})}/></label>
    <label className="inspector-field"><span>تكبير داخل الإطار · {Math.round((element.imageZoom??1)*100)}%</span><input aria-label="تكبير الصورة داخل الإطار" type="range" min="1" max="3" step=".05" value={element.imageZoom??1} onDoubleClick={()=>patch({imageZoom:1})} onChange={(event)=>patch({imageZoom:Number(event.target.value)})}/></label>
    <div className="image-actions"><button aria-pressed={!!element.flipX} onClick={()=>patch({flipX:!element.flipX})}>عكس أفقي</button><button aria-pressed={!!element.flipY} onClick={()=>patch({flipY:!element.flipY})}>عكس عمودي</button><button onClick={()=>patch({...imageAdjustmentDefaults,fit:'contain',filter:'none'})}>إعادة ضبط الصورة</button></div>
    <label className="inspector-field"><span>التأثير</span><select value={element.filter} onChange={(event)=>patch({filter:event.target.value as ImageElement['filter']})}><option value="none">طبيعي</option><option value="grayscale">أبيض وأسود</option><option value="sepia">دافئ</option><option value="contrast">تباين</option></select></label>
    <label className="inspector-field"><span>استدارة الحواف</span><input type="range" min="0" max="120" value={element.borderRadius} onDoubleClick={()=>patch({borderRadius:0})} onChange={(event)=>patch({borderRadius:Number(event.target.value)})}/></label>
    <label className="inspector-field"><span>الظل</span><input type="range" min="0" max="60" value={element.shadow} onDoubleClick={()=>patch({shadow:0})} onChange={(event)=>patch({shadow:Number(event.target.value)})}/></label>
    <p className="section-help">القصّ والتكبير لا يحذفان الصورة الأصلية. انقر مرتين على المنزلق لإعادة قيمته.</p>
  </section>;
}
