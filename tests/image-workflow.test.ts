import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {act,createElement} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import App from '../src/App';
import {prepareImage,type PreparedImage} from '../src/utils/images';
import {downloadBlob} from '../src/utils/files';
import type {Project} from '../src/domain/types';

vi.mock('../src/storage/projects',()=>({listProjects:vi.fn().mockResolvedValue([]),saveProject:vi.fn().mockResolvedValue(undefined),deleteProject:vi.fn(),duplicateStoredProject:vi.fn(),exportAllProjects:vi.fn(),listVersions:vi.fn(),loadProject:vi.fn(),loadVersion:vi.fn(),saveVersion:vi.fn()}));
vi.mock('../src/export/visual',()=>({exportPdf:vi.fn(),exportPngArchive:vi.fn(),exportPowerPoint:vi.fn()}));
vi.mock('../src/utils/images',async(importOriginal)=>({...await importOriginal<typeof import('../src/utils/images')>(),prepareImage:vi.fn()}));
vi.mock('../src/utils/files',async(importOriginal)=>({...await importOriginal<typeof import('../src/utils/files')>(),downloadBlob:vi.fn()}));

let root:Root,container:HTMLDivElement;
const src='data:image/png;base64,AAAA';
const prepared=(name:string):PreparedImage=>({src,name,width:400,height:800,bytes:4});
const findButton=(text:string)=>Array.from(container.querySelectorAll('button')).find((button)=>button.textContent===text)!;
async function click(text:string){const button=findButton(text);expect(button,`Missing button: ${text}`).toBeTruthy();await act(async()=>button.click())}
async function exported():Promise<Project>{
  await click('حفظ قابل للتعديل');
  const blob=vi.mocked(downloadBlob).mock.calls.at(-1)![1];
  const content=await new Promise<string>((resolve)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.readAsText(blob)});
  return JSON.parse(content);
}
beforeEach(async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.clearAllMocks();
  vi.mocked(prepareImage).mockImplementation(async(file)=>prepared(file.name));
  container=document.createElement('div');document.body.appendChild(container);root=createRoot(container);
  await act(async()=>root.render(createElement(App)));
  await click('عرض فارغ');await click('إضافة');
});
afterEach(async()=>{await act(async()=>root.unmount());container.remove();vi.unstubAllGlobals()});

describe('مسار الصور في الواجهة',()=>{
  it('يستورد صورتين معاً ويحافظ على العنصر الذي أضيف أثناء انتظار القراءة',async()=>{
    let finish!:(image:PreparedImage)=>void;
    vi.mocked(prepareImage).mockImplementationOnce(()=>new Promise((resolve)=>{finish=resolve}));
    const input=container.querySelector<HTMLInputElement>('input[type=file][multiple]')!;
    Object.defineProperty(input,'files',{value:[new File(['a'],'one.png'),new File(['b'],'two.png')],configurable:true});
    await act(async()=>input.dispatchEvent(new Event('change',{bubbles:true})));
    expect(container.textContent).toContain('جارٍ تضمين الصور');
    await click('حفظ قابل للتعديل');
    expect(downloadBlob).not.toHaveBeenCalled();
    expect(container.textContent).toContain('انتظر اكتمال تضمين الصور قبل التصدير');
    await click('نص');
    await act(async()=>finish(prepared('one.png')));
    const project=await exported(),elements=project.slides[0].elements;
    expect(elements.filter((element)=>element.kind==='image').map((element)=>element.name)).toEqual(['one.png','two.png']);
    expect(elements.at(-3)).toMatchObject({kind:'text',text:'اكتب فكرتك هنا'});
    expect(elements.at(-1)).toMatchObject({fit:'contain',width:250,height:500,src});
    const undo=container.querySelector<HTMLButtonElement>('[title="تراجع Ctrl+Z"]')!;
    await act(async()=>undo.click());
    expect((await exported()).slides[0].elements.filter((element)=>element.kind==='image')).toHaveLength(0);
  });
  it('يلصق صورة من الحافظة ويستقبل جميع صور الإسقاط دون اعتراض تحرير النصوص',async()=>{
    const paste=(target:EventTarget)=>{const event=new Event('paste',{bubbles:true,cancelable:true});Object.defineProperty(event,'clipboardData',{value:{files:[new File(['a'],'clipboard.png')]}});target.dispatchEvent(event);return event};
    const title=container.querySelector<HTMLInputElement>('[aria-label="اسم المشروع"]')!;
    await act(async()=>{expect(paste(title).defaultPrevented).toBe(false)});
    expect(prepareImage).not.toHaveBeenCalled();
    await act(async()=>{expect(paste(document.body).defaultPrevented).toBe(true)});
    const frame=container.querySelector<HTMLElement>('.canvas-frame')!;
    vi.spyOn(frame,'getBoundingClientRect').mockReturnValue({left:0,top:0,width:1120,height:630,right:1120,bottom:630,x:0,y:0,toJSON:()=>({})});
    const drop=new MouseEvent('drop',{bubbles:true,cancelable:true,clientX:560,clientY:315});
    Object.defineProperty(drop,'dataTransfer',{value:{files:[new File(['b'],'drop-one.png'),new File(['c'],'drop-two.png')]}});
    await act(async()=>frame.dispatchEvent(drop));
    const images=(await exported()).slides[0].elements.filter((element)=>element.kind==='image');
    expect(images.map((image)=>image.name)).toEqual(['clipboard.png','drop-one.png','drop-two.png']);
    expect(images[1]).toMatchObject({x:675,y:200,width:250,height:500});
  });
});
