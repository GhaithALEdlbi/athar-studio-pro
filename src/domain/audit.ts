import type {Project} from './types';

export interface AuditIssue {slideId:string;slideName:string;message:string}

export function auditProject(project:Project):AuditIssue[]{
  const issues:AuditIssue[]=[];
  for(const slide of project.slides){
    const add=(message:string)=>issues.push({slideId:slide.id,slideName:slide.name,message});
    if(!slide.elements.some((item)=>!item.hidden))add('الشريحة لا تحتوي على عناصر ظاهرة');
    for(const element of slide.elements){
      if(element.hidden)continue;
      if(element.x<0||element.y<0||element.x+element.width>1600||element.y+element.height>900)add(`العنصر «${element.name}» يتجاوز حدود الشريحة`);
      if(element.kind==='text'){
        if(!element.text.trim())add(`النص «${element.name}» فارغ`);
        if(element.fontSize<22)add(`خط «${element.name}» صغير للعرض على شاشة`);
        const charsPerLine=Math.max(1,Math.floor((element.width-Math.max(0,element.padding)*2)/(element.fontSize*.55)));
        const expectedLines=element.text.split('\n').reduce((count,line)=>count+Math.max(1,Math.ceil(line.length/charsPerLine)),0);
        const capacity=Math.max(1,Math.floor((element.height-Math.max(0,element.padding)*2)/(element.fontSize*element.lineHeight)));
        if(expectedLines>capacity+1)add(`قد يخرج النص «${element.name}» من إطاره؛ جرّب تقسيمه بين شريحتين أو اختصاره، ثم راجع المعاينة`);
      }
      if(element.kind==='image'&&!element.src)add(`الصورة «${element.name}» بلا ملف`);
      if(element.kind==='media'&&!element.src)add(`الوسيط «${element.name}» بلا ملف`);
      if(element.kind==='quiz'){
        if(!element.question.trim())add('سؤال تفاعلي بلا نص');
        if(['single','true-false'].includes(element.mode||'single')&&!element.options[element.correctIndex])add('إجابة صحيحة غير محددة للسؤال');
        if(element.mode==='multi'&&!(element.correctIndices||[]).length)add('السؤال متعدد الإجابات بلا إجابة صحيحة');
        if(element.mode==='fill'&&!element.answerText?.trim())add('سؤال ملء الفراغ بلا إجابة مقبولة');
        if(element.mode==='match'&&element.options.some((option)=>!option.match?.trim()))add('سؤال المطابقة يحتوي على زوج غير مكتمل');
      }
    }
  }
  return issues;
}
