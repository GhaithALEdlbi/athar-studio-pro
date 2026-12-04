import {describe,expect,it} from 'vitest';
import {createProject,quizElement,THEMES,timelineElement} from '../src/domain/factories';
import {historyReducer} from '../src/domain/history';
import {normalizeProject} from '../src/domain/migrate';
import {moveById} from '../src/domain/operations';
import {SLIDE_TEMPLATES} from '../src/domain/templates';
import {buildStandaloneHtml} from '../src/export/standalone';
import readyUmarLesson from '../src/data/umar-ready.json';

describe('نموذج المشروع',()=>{
  it('يوفر إحدى عشرة هوية وأحد عشر قالب شريحة',()=>{
    expect(THEMES).toHaveLength(11);
    expect(THEMES[0].id).toBe('athar-heritage');
    expect(SLIDE_TEMPLATES.some((template)=>template.id==='three-ideas')).toBe(true);
  });
  it('ينشئ مشروعًا سليمًا وعناصر مخطط قابلة للتحرير',()=>{
    const project=createProject('عرض تجريبي',THEMES[2]);
    const timeline=timelineElement(THEMES[2]);
    expect(project.version).toBe(2);
    expect(project.slides[0].elements.length).toBeGreaterThan(2);
    expect(timeline.items).toHaveLength(4);
  });
  it('يحافظ على التراجع والإعادة',()=>{
    const first=createProject('الأول');
    const second={...first,title:'الثاني'};
    const committed=historyReducer({past:[],present:first,future:[]},{type:'commit',project:second});
    const undone=historyReducer(committed,{type:'undo'});
    expect(undone.present.title).toBe('الأول');
    expect(historyReducer(undone,{type:'redo'}).present.title).toBe('الثاني');
  });
  it('يعيد ترتيب الشرائح بالسحب إلى الموضع المطلوب',()=>{
    const slides=[{id:'a'},{id:'b'},{id:'c'}];
    expect(moveById(slides,'c','a').map((item)=>item.id)).toEqual(['c','a','b']);
    expect(moveById(slides,'a','c').map((item)=>item.id)).toEqual(['b','c','a']);
  });
});

describe('التوافق والتصدير',()=>{
  it('يستورد مشروع 0.1 القديم',()=>{
    const migrated=normalizeProject({title:'قديم',slides:[{title:'مقدمة',body:'نص قديم',notes:'ملاحظة'}]});
    expect(migrated.version).toBe(2);
    expect(migrated.slides[0].elements.some((item)=>item.kind==='text')).toBe(true);
    expect(migrated.slides[0].notes).toBe('ملاحظة');
  });
  it('ينشئ HTML مستقلًا ويعقّم النصوص',()=>{
    const project=createProject('<script>alert(1)</script>');
    const html=buildStandaloneHtml(project,THEMES[0]);
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('data-action="next"');
    expect(html).not.toContain('<title><script>');
    expect(html).toContain('&lt;script&gt;');
  });
  it('يضمّن الاختبارات التفاعلية وإجاباتها في ملف العرض المستقل',()=>{
    const project=createProject('اختبار تفاعلي');
    project.slides[0].elements.push(quizElement(THEMES[0]));
    const html=buildStandaloneHtml(project,THEMES[0]);
    expect(html).toContain('data-quiz-option');
    expect(html).toContain('data-correct="1"');
    expect(html).toContain('إجابة صحيحة');
  });
  it('يوفر درس عمر جاهزًا داخل التطبيق بصوره وأسئلته ومراجعه',()=>{
    const lesson=normalizeProject(readyUmarLesson);
    expect(lesson.slides).toHaveLength(20);
    expect(lesson.themeId).toBe('athar-heritage');
    expect(lesson.slides.some((slide)=>slide.elements.some((item)=>item.kind==='image'&&item.src.startsWith('data:image/')))).toBe(true);
    expect(lesson.slides.some((slide)=>slide.elements.some((item)=>item.kind==='quiz'))).toBe(true);
    expect(lesson.slides.some((slide)=>slide.name.includes('المراجع'))).toBe(true);
  });
});

