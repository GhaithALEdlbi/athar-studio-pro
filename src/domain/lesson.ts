import {blankSlide,createProject,quizElement,tableElement,textElement,timelineElement} from './factories';
import type {Project,Theme} from './types';

export interface LessonInput {title:string;subject:string;audience:string;sections:string[];objectives:string[];question:string;theme:Theme}

export function createLesson(input:LessonInput):Project {
  const {title,subject,audience,sections,objectives,question,theme}=input;
  const project=createProject(title,theme);
  const cover=project.slides[0];
  const heading=cover.elements.find((item)=>item.kind==='text');
  if(heading?.kind==='text')heading.text=title;
  cover.notes=`المادة: ${subject}\nالفئة: ${audience}\nابدأ بسؤال يربط الدرس بمعرفة الطلاب السابقة.`;
  const intro=blankSlide(theme,'خطة الدرس');
  intro.elements=[textElement(theme,{text:'خطة الدرس',x:110,y:75,width:1370,height:110,fontSize:70}),tableElement(theme,{x:110,y:215,width:1370,height:520,cells:[['المحور','سؤال البداية'],...sections.map((section)=>[section,'ما الذي نعرفه عن هذا المحور؟'])],fontSize:sections.length>6?23:30})];
  project.slides.push(intro);
  if(objectives.length){const target=blankSlide(theme,'أهداف الدرس');target.elements=[textElement(theme,{text:'بنهاية الدرس أستطيع أن…',x:110,y:85,width:1370,height:110,fontSize:62}),textElement(theme,{text:objectives.map((item)=>`• ${item}`).join('\n'),x:160,y:260,width:1280,height:480,fontSize:38,fontWeight:400,lineHeight:1.75})];project.slides.push(target)}
  const map=blankSlide(theme,'مسار الدرس');map.elements=[timelineElement(theme,{title:'مسار الدرس',items:sections.map((section,index)=>({id:`lesson-step-${index}`,title:section,detail:'',color:index%2?theme.accent2:theme.accent})),x:90,y:170,width:1420,height:550})];project.slides.push(map);
  for(const [index,section] of sections.entries()){const slide=blankSlide(theme,section);slide.elements=[textElement(theme,{text:`${String(index+1).padStart(2,'0')}  ${section}`,x:110,y:100,width:1370,height:145,fontSize:62}),textElement(theme,{text:'أضف الفكرة الأساسية، مثالًا يقرّبها، ودليلًا أو صورة تساعد في شرحها.',x:160,y:310,width:1250,height:290,fontSize:38,fontWeight:400,color:theme.muted,lineHeight:1.6})];slide.notes=`محور ${index+1}: ${section}\nاستبدل النص الإرشادي بمحتوى موثق، ثم أضف مثالًا أو نشاطًا.`;project.slides.push(slide)}
  const activity=blankSlide(theme,'نشاط وتطبيق');activity.elements=[textElement(theme,{text:'نطبّق ما تعلّمناه',x:110,y:85,width:1370,height:120,fontSize:67}),textElement(theme,{text:'فكّر ← ناقش ← شارك\n\nاكتب هنا موقفًا أو نشاطًا يناسب الدرس.',x:180,y:290,width:1200,height:350,fontSize:43,fontWeight:400,lineHeight:1.6})];project.slides.push(activity);
  const check=blankSlide(theme,'تحقّق من الفهم');check.elements=[quizElement(theme,{question:question||`ما الفكرة الأهم في درس ${title}؟`,explanation:'عدّل الإجابة والتفسير بما يناسب محتوى درسك.'})];project.slides.push(check);
  const close=blankSlide(theme,'خلاصة الدرس');close.elements=[textElement(theme,{text:'ماذا بقي معنا من هذا الدرس؟',x:110,y:120,width:1370,height:120,fontSize:64}),textElement(theme,{text:sections.map((section)=>`• ${section}`).join('\n'),x:175,y:300,width:1200,height:420,fontSize:38,fontWeight:400,lineHeight:1.7})];project.slides.push(close);
  return project;
}
