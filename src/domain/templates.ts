import {blankSlide, comparisonElement, pyramidElement, quizElement, quoteElement, shapeElement, statsElement, textElement, timelineElement, uid} from './factories';
import type {Slide, Theme} from './types';

export interface SlideTemplate {
  id: string;
  name: string;
  category: 'أساسي' | 'بيانات' | 'سرد';
  create: (theme: Theme) => Slide;
}

export const SLIDE_TEMPLATES: SlideTemplate[] = [
  {id:'blank',name:'فارغة',category:'أساسي',create:(theme)=>blankSlide(theme,'شريحة فارغة')},
  {id:'hero',name:'عنوان قوي',category:'أساسي',create:(theme)=>{const s=blankSlide(theme,'عنوان قوي');s.elements=[shapeElement(theme,'circle',{x:1120,y:-160,width:620,height:620,opacity:.2,locked:true}),textElement(theme,{text:'عنوان يصنع الانطباع',x:150,y:220,width:1050,height:190,fontSize:86}),textElement(theme,{text:'رسالة مختصرة وواضحة تمهّد لما سيأتي',x:155,y:460,width:880,height:100,fontSize:30,fontWeight:400,color:theme.muted,fontFamily:theme.bodyFont}),shapeElement(theme,'line',{x:155,y:620,width:300,height:9,fill:theme.accent,stroke:theme.accent})];return s;}},
  {id:'section',name:'فاصل محور',category:'أساسي',create:(theme)=>{const s=blankSlide(theme,'فاصل محور');s.elements=[textElement(theme,{text:'02',x:150,y:145,width:230,height:150,fontSize:110,color:theme.accent}),textElement(theme,{text:'المحور الجديد',x:150,y:335,width:1150,height:160,fontSize:82}),textElement(theme,{text:'جملة قصيرة تساعد الجمهور على الانتقال بين أجزاء القصة',x:155,y:545,width:920,height:90,fontSize:28,fontWeight:400,color:theme.muted,fontFamily:theme.bodyFont})];return s;}},
  {id:'split',name:'نص وصورة',category:'سرد',create:(theme)=>{const s=blankSlide(theme,'نص وصورة');s.elements=[shapeElement(theme,'rectangle',{name:'مساحة صورة',x:865,y:85,width:610,height:730,fill:theme.surface,borderRadius:theme.radius}),textElement(theme,{text:'قصة تستحق أن تُروى',x:120,y:150,width:650,height:190,fontSize:68}),textElement(theme,{text:'استخدم هذا الجانب لشرح الفكرة بسياق واضح. اسحب صورة إلى المساحة المقابلة ثم عدّل حجمها وموقعها بحرية.',x:125,y:390,width:630,height:260,fontSize:29,fontWeight:400,color:theme.muted,fontFamily:theme.bodyFont,lineHeight:1.75}),shapeElement(theme,'line',{x:125,y:705,width:220,height:8,fill:theme.accent,stroke:theme.accent})];return s;}},
  {id:'quote',name:'اقتباس',category:'سرد',create:(theme)=>{const s=blankSlide(theme,'اقتباس');s.elements=[quoteElement(theme)];return s;}},
  {id:'quiz',name:'سؤال تفاعلي',category:'بيانات',create:(theme)=>{const s=blankSlide(theme,'سؤال تفاعلي');s.elements=[quizElement(theme)];return s;}},
  {id:'timeline',name:'خط زمني',category:'بيانات',create:(theme)=>{const s=blankSlide(theme,'خط زمني');s.elements=[timelineElement(theme)];return s;}},
  {id:'comparison',name:'مقارنة',category:'بيانات',create:(theme)=>{const s=blankSlide(theme,'مقارنة');s.elements=[comparisonElement(theme)];return s;}},
  {id:'three-ideas',name:'ثلاث أفكار',category:'أساسي',create:(theme)=>{const s=blankSlide(theme,'ثلاث أفكار');s.elements=[textElement(theme,{text:'ثلاث أفكار رئيسية',x:110,y:70,width:1380,height:120,fontSize:62}),...['الفكرة الأولى','الفكرة الثانية','الفكرة الثالثة'].flatMap((label,index)=>{const x=105+index*475;return [shapeElement(theme,'rectangle',{x,y:260,width:440,height:470,fill:theme.surface,borderRadius:theme.radius}),textElement(theme,{text:label,x:x+30,y:305,width:380,height:100,fontSize:38,color:theme.accent}),textElement(theme,{text:'أضف شرح الفكرة هنا.',x:x+30,y:440,width:380,height:200,fontSize:28,fontWeight:400,color:theme.text})]})];return s;}},
  {id:'pyramid',name:'هرم',category:'بيانات',create:(theme)=>{const s=blankSlide(theme,'هرم');s.elements=[pyramidElement(theme)];return s;}},
  {id:'stats',name:'إحصائيات',category:'بيانات',create:(theme)=>{const s=blankSlide(theme,'إحصائيات');s.elements=[statsElement(theme)];return s;}},
  {id:'agenda',name:'محاور العرض',category:'أساسي',create:(theme)=>{const s=blankSlide(theme,'محاور العرض');s.elements=[textElement(theme,{text:'محاور العرض',x:120,y:90,width:900,height:130,fontSize:64}),...['الفكرة','الفرصة','الخطة','النتيجة'].map((label,index)=>shapeElement(theme,'rectangle',{id:uid('shape'),name:label,x:120+(index%2)*700,y:280+Math.floor(index/2)*230,width:640,height:180,fill:theme.surface,borderRadius:theme.radius})),...['01  الفكرة','02  الفرصة','03  الخطة','04  النتيجة'].map((label,index)=>textElement(theme,{id:uid('text'),name:label,text:label,x:160+(index%2)*700,y:325+Math.floor(index/2)*230,width:550,height:95,fontSize:34,color:index===0?theme.accent:theme.text}))];return s;}},
];

