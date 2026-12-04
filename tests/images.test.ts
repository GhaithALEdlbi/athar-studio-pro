import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {JSDOM} from 'jsdom';
import {ElementContent} from '../src/components/ElementContent';
import {createProject,THEMES} from '../src/domain/factories';
import {createImageElement,imagePlacement} from '../src/domain/images';
import {historyReducer} from '../src/domain/history';
import {normalizeProject} from '../src/domain/migrate';
import {buildStandaloneHtml} from '../src/export/standalone';
import {detectImageType,imageFromUrl,imageTransferSources,prepareImage} from '../src/utils/images';
import {embedProjectImages} from '../src/utils/embedProjectImages';

const png=new Uint8Array([137,80,78,71,13,10,26,10,0,0]);
const src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/rQAAAABJRU5ErkJggg==';
const theme=THEMES[0];
const prepared={src,name:'صورة.png',width:900,height:1600,bytes:100};
const makeImage=()=>createImageElement(prepared,theme);
let decodeFailure=false,decodedWidth=900,decodedHeight=1600,decodeCalls=0;

beforeEach(()=>{
  decodeFailure=false;decodedWidth=900;decodedHeight=1600;decodeCalls=0;
  vi.stubGlobal('Image',class {
    naturalWidth=decodedWidth;naturalHeight=decodedHeight;onload:(()=>void)|null=null;onerror:(()=>void)|null=null;
    set src(value:string){if(value){decodeCalls++;queueMicrotask(()=>decodeFailure?this.onerror?.():this.onload?.())}}
  });
});
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks()});

describe('استيراد الصور وتضمينها',()=>{
  it('يستورد ملفاً بلا MIME اعتماداً على محتواه ويفحص حتى الصور الصغيرة',async()=>{
    const result=await prepareImage(new File([png],'portrait.png'));
    expect(result.src).toMatch(/^data:image\/png;base64,/);
    expect(result).toMatchObject({width:900,height:1600});
    expect(decodeCalls).toBe(1);
  });
  it('يرفض الملف التالف حتى لو كان اسمه وMIME يشيران إلى صورة',async()=>{
    await expect(prepareImage(new File(['not a picture'],'fake.png',{type:'image/png'}))).rejects.toThrow('اختر صورة');
    decodeFailure=true;
    await expect(prepareImage(new File([png],'broken.png'))).rejects.toThrow('تالفاً');
  });
  it('يحافظ على GIF ويحوّل BMP إلى صورة محمولة',async()=>{
    const gif=await prepareImage(new File(['GIF89a123'],'animated.gif'));
    expect(gif.src).toMatch(/^data:image\/gif;base64,/);
    vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue({drawImage:vi.fn()} as unknown as CanvasRenderingContext2D);
    const encode=vi.spyOn(HTMLCanvasElement.prototype,'toDataURL').mockReturnValue('data:image/webp;base64,AAA=');
    const bmp=await prepareImage(new File(['BM123'],'image.bmp'));
    expect(bmp.src).toMatch(/^data:image\/webp/);expect(encode).toHaveBeenCalledWith('image/webp',.9);
  });
  it('يخفض أبعاد PNG الكبيرة مع إبقاء صيغة تدعم الشفافية',async()=>{
    decodedWidth=6000;decodedHeight=3000;
    const draw=vi.fn();vi.spyOn(HTMLCanvasElement.prototype,'getContext').mockReturnValue({drawImage:draw} as unknown as CanvasRenderingContext2D);
    const encode=vi.spyOn(HTMLCanvasElement.prototype,'toDataURL').mockReturnValue('data:image/png;base64,AA==');
    await prepareImage(new File([png],'large.png'));
    expect(draw.mock.calls[0].slice(1)).toEqual([0,0,2560,1280]);expect(encode).toHaveBeenCalledWith('image/png',.9);
  });
  it('يتعرف على AVIF ويرفض SVG وHTML',()=>{
    expect(detectImageType(new TextEncoder().encode('\0\0\0\u001cftypavif'))).toBe('image/avif');
    expect(detectImageType(new TextEncoder().encode('<svg onload="alert(1)">'))).toBeNull();
    expect(detectImageType(new TextEncoder().encode('<html>'))).toBeNull();
  });
  it('يحوّل الرابط إلى بيانات مضمّنة دون إرسال بيانات حسابات',async()=>{
    const fetcher=vi.fn().mockResolvedValue(new Response(png,{headers:{'content-type':'application/octet-stream'}}));
    vi.stubGlobal('fetch',fetcher);
    const file=await imageFromUrl('https://example.test/photo.png');
    const image=await prepareImage(file);
    expect(image.src.startsWith('data:image/png;base64,')).toBe(true);
    expect(fetcher.mock.calls[0][1]).toMatchObject({credentials:'omit',referrerPolicy:'no-referrer'});
  });
  it('يفسر منع الاستيراد المباشر ولا يحتفظ برابط خارجي بديل',async()=>{
    vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new TypeError('CORS')));
    await expect(imageFromUrl('https://example.test/image.png')).rejects.toThrow('نزّلها إلى جهازك');
    await expect(imageFromUrl('file:///etc/passwd')).rejects.toThrow('https://');
  });
  it('يلتقط جميع ملفات الإسقاط ويقرأ صورة HTML دون تنفيذ محتواها',()=>{
    const a=new File([png],'a.png'),b=new File([png],'b.png');
    expect(imageTransferSources({files:[a,b]} as unknown as DataTransfer)).toEqual([a,b]);
    const transfer={files:[],items:[],getData:(type:string)=>type==='text/html'?'<img src="https://example.test/p.png" onerror="alert(1)">':''};
    expect(imageTransferSources(transfer as unknown as DataTransfer)).toEqual(['https://example.test/p.png']);
  });
  it('يضمّن رابطاً مشتركاً مرة واحدة عبر الشريحة والقالب ويبلغ عن الرابط المفقود',async()=>{
    const fetcher=vi.fn().mockImplementation((url:string)=>url.includes('bad')?Promise.reject(new TypeError('CORS')):Promise.resolve(new Response(png)));
    vi.stubGlobal('fetch',fetcher);
    const project=createProject();const image={...makeImage(),src:'https://example.test/photo.png'};
    project.slides[0].elements=[image];project.slides[0].backgroundImage='https://example.test/bad.png';
    project.customTemplates=[{id:'template',name:'قالب',slide:structuredClone(project.slides[0]),createdAt:1}];
    const result=await embedProjectImages(project);
    const restored=normalizeProject(result.project);
    expect(result).toMatchObject({embedded:1,failed:1});expect(fetcher).toHaveBeenCalledTimes(2);
    expect(restored.slides[0].elements[0]).toMatchObject({src:expect.stringMatching(/^data:image\/png;base64,/)});
    expect(restored.customTemplates[0].slide.elements[0]).toMatchObject({src:expect.stringMatching(/^data:image\/png;base64,/)});
    expect(project.slides[0].elements[0]).toMatchObject({src:'https://example.test/photo.png'});
  });
});

describe('إطار الصورة والحفظ والتراجع',()=>{
  it('يحافظ على النسبة الأصلية ويضع الإسقاط عند حافة الشريحة داخل حدودها',()=>{
    const frame=imagePlacement(900,1600,{x:1599,y:899});
    expect(frame.width/frame.height).toBeCloseTo(900/1600,2);
    expect(frame.x+frame.width).toBeLessThanOrEqual(1600);expect(frame.y+frame.height).toBeLessThanOrEqual(900);
    expect(makeImage().fit).toBe('contain');
  });
  it('لا يلغي تعديلات المستخدم أثناء القراءة ويضيف الدفعة كتراجع واحد',()=>{
    const project=createProject('قبل الاستيراد'),slideId=project.slides[0].id;
    const edited={...project,title:'تعديل أثناء القراءة'};
    const before={past:[project],present:edited,future:[]};
    const first=makeImage(),second=makeImage();
    const state=historyReducer(before,{type:'import-images',projectId:project.id,slideId,images:[first,second]});
    expect(state.present.title).toBe('تعديل أثناء القراءة');
    expect(state.present.slides[0].elements.slice(-2)).toEqual([first,second]);
    expect(historyReducer(state,{type:'undo'}).present).toEqual(edited);
    expect(historyReducer(before,{type:'import-images',projectId:'مشروع آخر',slideId,images:[first]})).toBe(before);
    expect(historyReducer(before,{type:'import-images',projectId:project.id,slideId:'محذوفة',images:[first]})).toBe(before);
  });
  it('يحافظ عند الاستبدال على أحدث إطار ويعيد ضبط القصّ دون تغيير صورة أخرى',()=>{
    const project=createProject();const target={...makeImage(),x:120,width:400,fit:'cover' as const,imageZoom:2,flipX:true};
    project.slides[0].elements=[target];const replacement={...makeImage(),src:'data:image/png;base64,AAAA'};
    const result=historyReducer({past:[],present:project,future:[]},{type:'import-images',projectId:project.id,slideId:project.slides[0].id,images:[replacement],replaceId:target.id});
    expect(result.present.slides[0].elements[0]).toMatchObject({id:target.id,x:120,width:400,fit:'cover',imageZoom:1,flipX:false,src:replacement.src});
  });
  it('يحفظ القصّ والتكبير والعكس والتضمين بالتطابق بين المحرر وHTML',()=>{
    const project=createProject();const image={...makeImage(),fit:'cover' as const,positionX:23,positionY:76,imageZoom:1.75,flipX:true,opacity:0};
    project.slides[0].elements=[image];
    const restored=normalizeProject(JSON.parse(JSON.stringify(project)));
    expect(restored.slides[0].elements[0]).toMatchObject({...image});
    const editor=new JSDOM(renderToStaticMarkup(createElement(ElementContent,{element:image,theme})));
    const exported=new JSDOM(buildStandaloneHtml(restored,theme));
    const a=editor.window.document.querySelector('img')!,b=exported.window.document.querySelector('img')!;
    expect(b.src).toBe(src);expect(b.style.objectFit).toBe(a.style.objectFit);expect(b.style.objectPosition).toBe(a.style.objectPosition);expect(b.style.transform).toBe(a.style.transform);
    expect(b.style.transformOrigin).toBe(a.style.transformOrigin);
    editor.window.close();exported.window.close();
  });
});
