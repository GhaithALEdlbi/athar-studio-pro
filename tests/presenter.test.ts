import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {act,createElement} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {Presenter} from '../src/components/Presenter';
import {RevealPanel} from '../src/components/RevealPanel';
import {blankSlide,createProject,THEMES,textElement} from '../src/domain/factories';
import {buildStandaloneHtml} from '../src/export/standalone';
import {normalizeProject} from '../src/domain/migrate';
import {JSDOM} from 'jsdom';

let root:Root,container:HTMLDivElement;
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);container=document.createElement('div');document.body.appendChild(container);root=createRoot(container)});
afterEach(async()=>{await act(async()=>root.unmount());container.remove();vi.unstubAllGlobals()});

describe('التقديم',()=>{
  it('يرسم خطاً عند الضغط والتحريك دون انهيار الواجهة',async()=>{
    const project=createProject('عرض',THEMES[0]);
    await act(async()=>root.render(createElement(Presenter,{project,theme:THEMES[0],onClose:vi.fn()})));
    const pen=[...container.querySelectorAll('button')].find((button)=>button.textContent==='قلم')!;
    await act(async()=>pen.click());
    const stage=container.querySelector<HTMLElement>('.presentation-scale')!;
    stage.setPointerCapture=vi.fn();
    vi.spyOn(stage,'getBoundingClientRect').mockReturnValue({left:0,top:0,width:800,height:450,right:800,bottom:450,x:0,y:0,toJSON:()=>({})});
    await act(async()=>{stage.dispatchEvent(new MouseEvent('pointerdown',{bubbles:true,clientX:50,clientY:100}));stage.dispatchEvent(new MouseEvent('pointermove',{bubbles:true,clientX:100,clientY:150}));stage.dispatchEvent(new MouseEvent('pointerup',{bubbles:true}))});
    expect(container.querySelector('polyline')?.getAttribute('points')).toBe('100,200 200,300');
    const undo=[...container.querySelectorAll('button')].find((button)=>button.textContent==='تراجع عن خط')!;
    await act(async()=>undo.click());expect(container.querySelector('polyline')).toBeNull();
  });
  it('يظهر العناصر حسب ترتيب ظهور مستقل عن ترتيب طبقاتها',async()=>{
    const project=createProject('عرض',THEMES[0]);
    project.slides[0].elements=[textElement(THEMES[0],{text:'ثانياً',reveal:true,revealOrder:2}),textElement(THEMES[0],{text:'أولاً',reveal:true,revealOrder:1})];
    await act(async()=>root.render(createElement(Presenter,{project,theme:THEMES[0],onClose:vi.fn()})));
    const next=container.querySelector<HTMLButtonElement>('.presenter footer button:last-child')!;
    expect(container.querySelector('.presentation-slide')?.textContent).not.toContain('أولاً');
    await act(async()=>next.click());
    expect(container.querySelector('.presentation-slide')?.textContent).toContain('أولاً');
    expect(container.querySelector('.presentation-slide')?.textContent).not.toContain('ثانياً');
    await act(async()=>next.click());
    expect(container.querySelector('.presentation-slide')?.textContent).toContain('ثانياً');
  });
  it('يقبل أوامر نافذة المحاضر المرتبطة فقط',async()=>{
    const project=createProject('عرض',THEMES[0]);project.slides.push(blankSlide(THEMES[0],'التالي'));
    const child={postMessage:vi.fn(),focus:vi.fn(),close:vi.fn()} as unknown as Window;
    vi.spyOn(window,'open').mockReturnValue(child);
    await act(async()=>root.render(createElement(Presenter,{project,theme:THEMES[0],onClose:vi.fn()})));
    const open=[...container.querySelectorAll('button')].find((button)=>button.textContent==='نافذة المحاضر')!;
    await act(async()=>open.click());expect(child.postMessage).toHaveBeenCalled();
    await act(async()=>window.dispatchEvent(new MessageEvent('message',{source:child,data:{type:'athar-speaker-action',action:'next'}})));
    expect(container.querySelector('.presenter footer span')?.textContent).toContain('2 / 2');
    vi.restoreAllMocks();
  });
  it('يعيد ترتيب الظهور دون تغيير ترتيب طبقات الشريحة',async()=>{
    const slide=blankSlide(THEMES[0],'شريحة');
    const first=textElement(THEMES[0],{name:'الأول',reveal:true,revealOrder:1}),second=textElement(THEMES[0],{name:'الثاني',reveal:true,revealOrder:2});
    slide.elements=[first,second];const change=vi.fn();
    await act(async()=>root.render(createElement(RevealPanel,{slide,onChange:change,onPreview:vi.fn()})));
    await act(async()=>container.querySelector<HTMLButtonElement>('[aria-label="تقديم الثاني"]')!.click());
    const updated=change.mock.calls[0][0];
    expect(updated.map((element:{id:string})=>element.id)).toEqual([first.id,second.id]);
    expect(updated.map((element:{revealOrder:number})=>element.revealOrder)).toEqual([2,1]);
  });
  it('يحفظ الترتيب ويعرض العناصر المشتركة معاً في HTML المستقل ويدعم الرجوع',()=>{
    const project=createProject('عرض',THEMES[0]);
    project.slides[0].elements=[textElement(THEMES[0],{text:'آخر',reveal:true,revealOrder:8}),textElement(THEMES[0],{text:'أول',reveal:true,revealOrder:2}),textElement(THEMES[0],{text:'مع أول',reveal:true,revealOrder:2})];
    const restored=normalizeProject(JSON.parse(JSON.stringify(project)));
    const dom=new JSDOM(buildStandaloneHtml(restored,THEMES[0]),{runScripts:'dangerously'});
    const doc=dom.window.document;
    const items=[...doc.querySelectorAll<HTMLElement>('[data-click-reveal]')];
    expect(items.map((item)=>item.style.visibility)).toEqual(['hidden','hidden','hidden']);
    doc.querySelector<HTMLButtonElement>('[data-action=next]')!.click();
    expect(items.map((item)=>item.style.visibility)).toEqual(['hidden','visible','visible']);
    doc.querySelector<HTMLButtonElement>('[data-action=next]')!.click();
    expect(items.map((item)=>item.style.visibility)).toEqual(['visible','visible','visible']);
    doc.querySelector<HTMLButtonElement>('[data-action=prev]')!.click();
    expect(items.map((item)=>item.style.visibility)).toEqual(['hidden','visible','visible']);
    dom.window.close();
  });
});
