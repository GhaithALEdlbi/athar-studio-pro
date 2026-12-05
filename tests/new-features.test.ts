import {describe,expect,it} from 'vitest';
import {JSDOM} from 'jsdom';
import JSZip from 'jszip';
import PptxGenJS from 'pptxgenjs';
import {blankSlide,createProject,quizElement,textElement,THEMES} from '../src/domain/factories';
import {normalizeProject} from '../src/domain/migrate';
import {historyReducer} from '../src/domain/history';
import {createImageElement} from '../src/domain/images';
import {adjustTextSpans,textSegments} from '../src/domain/richText';
import {buildStandaloneHtml} from '../src/export/standalone';
import {addEditableSlide,canExportEditable} from '../src/export/editablePptx';

describe('ميزات العرض المتقدمة',()=>{
  it('يحفظ تنسيق النص ويصدره آمناً مع خطوط عربية مضمنة',()=>{
    const project=createProject('عرض',THEMES[0]);
    project.slides[0].elements=[textElement(THEMES[0],{text:'فكرة مهمة',spans:[{start:0,end:4,bold:true,color:'#123456'}]})];
    const restored=normalizeProject(JSON.parse(JSON.stringify(project))),element=restored.slides[0].elements[0];
    if(element.kind!=='text')throw Error('wrong kind');
    expect(textSegments(element)[0]).toMatchObject({text:'فكرة',bold:true,color:'#123456'});
    const html=buildStandaloneHtml(restored,THEMES[0]);
    expect(html).toContain('font-weight:800;color:#123456');expect(html).toContain('@font-face');
    expect(adjustTextSpans('فكرة مهمة','هذه فكرة مهمة',element.spans||[])[0]).toMatchObject({start:4,end:8});
  });
  it('ينقل الإجابة الخاطئة إلى شريحة الشرح في HTML مع إبقاء التلميح',()=>{
    const project=createProject('درس',THEMES[0]),explanation=blankSlide(THEMES[0],'شرح');project.slides.push(explanation);
    project.slides[0].elements=[quizElement(THEMES[0],{mode:'single',correctIndex:0,wrongTargetId:explanation.id,hint:'فكّر مجدداً'})];
    const dom=new JSDOM(buildStandaloneHtml(project,THEMES[0]),{runScripts:'dangerously'}),doc=dom.window.document;
    doc.querySelectorAll<HTMLButtonElement>('[data-quiz-option]')[1].click();
    expect(doc.querySelector('summary')?.textContent).toBe('تلميح');
    doc.querySelector<HTMLButtonElement>('[data-quiz-jump]')!.click();
    expect(doc.querySelector('.page.active')?.getAttribute('data-slide-id')).toBe(explanation.id);dom.window.close();
  });
  it('يستبدل الصورة في المشروع مع إبقاء الإطارات والعناصر المقفلة ويمكن التراجع',()=>{
    const project=createProject('صور',THEMES[0]);const a=createImageElement({src:'data:image/png;base64,AAAA',name:'a',width:100,height:100,bytes:4},THEMES[0]);
    const locked={...structuredClone(a),id:'locked',locked:true};project.slides[0].elements=[a,locked];project.slides[0].backgroundImage=a.src;
    const replacement=createImageElement({src:'data:image/png;base64,BBBB',name:'b',width:200,height:100,bytes:4},THEMES[0]);
    const state=historyReducer({past:[],present:project,future:[]},{type:'replace-image-everywhere',projectId:project.id,source:a.src,image:replacement});
    expect(state.present.slides[0].backgroundImage).toBe(replacement.src);expect(state.present.slides[0].elements[0]).toMatchObject({src:replacement.src,width:a.width});expect(state.present.slides[0].elements[1]).toMatchObject({src:a.src});
    expect(historyReducer(state,{type:'undo'}).present.slides[0].backgroundImage).toBe(a.src);
  });
  it('يصدر الصورة البسيطة كعنصر PowerPoint مستقل',async()=>{
    const slide=blankSlide(THEMES[0],'صورة'),picture=createImageElement({src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlE2V8AAAAASUVORK5CYII=',name:'a',width:1,height:1,bytes:68},THEMES[0]);
    picture.borderRadius=0;picture.borderWidth=0;picture.shadow=0;slide.elements=[picture];expect(canExportEditable(slide)).toBe(true);
    const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';addEditableSlide(pptx,slide);
    const zip=await JSZip.loadAsync(await pptx.write({outputType:'nodebuffer'}) as Buffer);
    expect(await zip.file('ppt/slides/slide1.xml')!.async('string')).toContain('<p:pic>');
  });
});
