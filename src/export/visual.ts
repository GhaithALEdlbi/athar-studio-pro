import {toPng} from 'html-to-image';
import {jsPDF} from 'jspdf';
import PptxGenJS from 'pptxgenjs';
import JSZip from 'jszip';
import type {Project,Theme} from '../domain/types';
import {buildStandaloneHtml} from './standalone';
import {cleanFileName,downloadBlob} from '../utils/files';
import {addEditableSlide,canExportEditable} from './editablePptx';

async function captureSlides(project:Project,theme:Theme,onProgress?:(done:number,total:number)=>void):Promise<string[]>{
  const frame=document.createElement('iframe');
  frame.setAttribute('aria-hidden','true');
  frame.style.cssText='position:fixed;left:-20000px;top:0;width:1600px;height:900px;border:0;pointer-events:none';
  document.body.appendChild(frame);
  try{
    const loaded=new Promise<void>((resolve,reject)=>{frame.onload=()=>resolve();frame.onerror=()=>reject(new Error('تعذر تجهيز معاينة التصدير'))});
    frame.srcdoc=buildStandaloneHtml(project,theme,false);
    await loaded;
    const doc=frame.contentDocument;if(!doc)throw new Error('تعذر الوصول إلى معاينة التصدير');
    await doc.fonts.ready;
    await Promise.all([...doc.images].map((image)=>image.decode().catch(()=>{throw new Error(`تعذر تضمين الصورة «${image.alt||'بدون اسم'}» في التصدير؛ استبدلها من خصائص الصورة ثم أعد المحاولة`)})));
    const pages=[...doc.querySelectorAll<HTMLElement>('.page')];
    const images:string[]=[];
    for(let i=0;i<pages.length;i++){
      const page=pages[i];
      page.style.display='block';page.style.transform='none';
      page.querySelectorAll<HTMLElement>('[data-click-reveal]').forEach((item)=>item.style.visibility='visible');
      images.push(await toPng(page,{width:1600,height:900,pixelRatio:1,cacheBust:false}));
      page.style.display='none';
      onProgress?.(i+1,pages.length);
    }
    return images;
  }finally{frame.remove()}
}

function pngBytes(dataUrl:string):Uint8Array{
  const binary=atob(dataUrl.slice(dataUrl.indexOf(',')+1));
  return Uint8Array.from(binary,(character)=>character.charCodeAt(0));
}

export async function exportPngArchive(project:Project,theme:Theme,onProgress?:(done:number,total:number)=>void):Promise<void>{
  const images=await captureSlides(project,theme,onProgress),zip=new JSZip();
  images.forEach((image,index)=>zip.file(`slide-${String(index+1).padStart(3,'0')}.png`,pngBytes(image)));
  const blob=await zip.generateAsync({type:'blob',compression:'DEFLATE'});
  downloadBlob(`${cleanFileName(project.title)}-images.zip`,blob);
}

export async function exportPdf(project:Project,theme:Theme,onProgress?:(done:number,total:number)=>void):Promise<void>{
  const images=await captureSlides(project,theme,onProgress);
  const pdf=new jsPDF({orientation:'landscape',unit:'px',format:[1600,900],compress:true,hotfixes:['px_scaling']});
  images.forEach((image,index)=>{if(index)pdf.addPage([1600,900],'landscape');pdf.addImage(image,'PNG',0,0,1600,900)});
  pdf.save(`${cleanFileName(project.title)}.pdf`);
}

export async function exportPowerPoint(project:Project,theme:Theme,onProgress?:(done:number,total:number)=>void):Promise<void>{
  const images=await captureSlides(project,theme,onProgress),pptx=new PptxGenJS();
  pptx.layout='LAYOUT_WIDE';pptx.author='أَثَر Studio Pro';pptx.subject='عرض محلي من أَثَر';pptx.title=project.title;
  images.forEach((image,index)=>{const source=project.slides[index];if(canExportEditable(source))addEditableSlide(pptx,source);else{const slide=pptx.addSlide();slide.addImage({data:image,x:0,y:0,w:13.333333,h:7.5});if(source.notes)slide.addNotes(source.notes)}});
  await pptx.writeFile({fileName:`${cleanFileName(project.title)}.pptx`});
}
