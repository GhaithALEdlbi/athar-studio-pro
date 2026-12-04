import {describe,expect,it} from 'vitest';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import {blankSlide,createProject,textElement,THEMES} from '../src/domain/factories';
import {addEditableSlide,canExportEditable} from '../src/export/editablePptx';
import {makeProjectArchive,readProjectArchive} from '../src/utils/projectArchive';

describe('حفظ المشروع والتصدير',()=>{
  it('يعيد فتح المشروع المضغوط مع الصور والبيانات',async()=>{
    const project=createProject('درس تجريبي',THEMES[0]);
    project.slides[0].backgroundImage='data:image/png;base64,AAAA';
    const blob=await makeProjectArchive(project);
    const buffer=await new Promise<ArrayBuffer>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result as ArrayBuffer);reader.onerror=()=>reject(reader.error);reader.readAsArrayBuffer(blob)});
    const file={name:'lesson.atharzip',size:buffer.byteLength,arrayBuffer:async()=>buffer} as File;
    expect(await readProjectArchive(file)).toEqual(project);
  });
  it('ينشئ نصاً عربياً قابلاً للتحرير ويتجنب تمثيل الشرائح المعقدة بشكل ناقص',async()=>{
    const slide=blankSlide(THEMES[0],'اختبار');
    slide.elements=[textElement(THEMES[0],{text:'نص عربي قابل للتعديل',background:'transparent'})];
    expect(canExportEditable(slide)).toBe(true);
    const pptx=new PptxGenJS();pptx.layout='LAYOUT_WIDE';addEditableSlide(pptx,slide);
    const data=await pptx.write({outputType:'nodebuffer'});
    const zip=await JSZip.loadAsync(data as Buffer);
    const xml=await zip.file('ppt/slides/slide1.xml')!.async('string');
    expect(xml).toContain('نص عربي قابل للتعديل');
    slide.backgroundImage='data:image/png;base64,AAAA';
    expect(canExportEditable(slide)).toBe(false);
  });
});
