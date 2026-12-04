import {describe,expect,it} from 'vitest';
import {JSDOM} from 'jsdom';
import {auditProject} from '../src/domain/audit';
import {renderChartSvg} from '../src/domain/chart';
import {renderMapSvg} from '../src/domain/map';
import {chartElement,createProject,mapElement,quizElement,THEMES} from '../src/domain/factories';
import {createLesson} from '../src/domain/lesson';
import {normalizeProject} from '../src/domain/migrate';
import {buildStandaloneHtml} from '../src/export/standalone';

const theme=THEMES[0];

describe('الأدوات المتقدمة',()=>{
  it('ينشئ درسًا من محاور ديناميكية مع خطة وخط زمني ونشاط واختبار',()=>{
    const lesson=createLesson({title:'القدوات',subject:'تاريخ',audience:'طلاب',sections:['الأول','الثاني','الثالث'],objectives:['أفهم الفكرة'],question:'ما الصحيح؟',theme});
    expect(lesson.slides.map((slide)=>slide.name)).toEqual(['الغلاف','خطة الدرس','أهداف الدرس','مسار الدرس','الأول','الثاني','الثالث','نشاط وتطبيق','تحقّق من الفهم','خلاصة الدرس']);
    expect(lesson.slides[1].elements.some((element)=>element.kind==='table')).toBe(true);
    expect(lesson.slides[3].elements.find((element)=>element.kind==='timeline')).toMatchObject({items:[{title:'الأول'},{title:'الثاني'},{title:'الثالث'}]});
  });

  it('يحفظ خلفية القالب وملاحظاته وانتقاله عند الاستيراد',()=>{
    const project=createProject('قوالب',theme);
    const slide={...project.slides[0],background:'#123456',notes:'ملاحظة القالب',transition:'zoom' as const};
    project.customTemplates=[{id:'one',name:'خاص',slide,createdAt:Date.now()}];
    const restored=normalizeProject(project).customTemplates[0].slide;
    expect(restored.background).toBe('#123456');
    expect(restored.notes).toBe('ملاحظة القالب');
    expect(restored.transition).toBe('zoom');
  });

  it('يعقّم النصوص داخل المخططات وخرائط المفاهيم',()=>{
    const chart=chartElement(theme,{title:'<script>bad</script>',items:[{id:'x',label:'<b>raw</b>',value:5,color:'#123456'}]});
    const map=mapElement(theme,{title:'<img src=x>',nodes:[{id:'x',parentId:null,label:'<svg>',color:'#123456'}]});
    expect(renderChartSvg(chart)).toContain('&lt;script&gt;');
    expect(renderChartSvg(chart)).not.toContain('<script>');
    expect(renderMapSvg(map)).toContain('&lt;svg&gt;');
    expect(renderMapSvg(map)).not.toContain('<img src=x>');
  });

  it('يفحص السؤال ناقص الإجابة قبل العرض',()=>{
    const project=createProject('فحص',theme);
    project.slides[0].elements.push(quizElement(theme,{mode:'fill',answerText:''}));
    expect(auditProject(project).some((item)=>item.message.includes('بلا إجابة مقبولة'))).toBe(true);
  });

  it('يشغّل ملف العرض المستقل ويصحح السؤال متعدد الإجابات',()=>{
    const project=createProject('سؤال',theme);
    project.slides[0].elements=[quizElement(theme,{mode:'multi',correctIndices:[0,2],options:[{id:'a',text:'الأول'},{id:'b',text:'الثاني'},{id:'c',text:'الثالث'}]})];
    const html=buildStandaloneHtml(project,theme);
    const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true});
    const doc=dom.window.document;
    const choices=doc.querySelectorAll<HTMLElement>('[data-quiz-option]');
    choices[0].click();choices[2].click();
    doc.querySelector<HTMLElement>('[data-quiz-check]')?.click();
    expect(doc.querySelector('.quiz-feedback')?.textContent).toContain('إجابة صحيحة');
    dom.window.close();
  });
});
