import JSZip from 'jszip';
import type {Project} from '../domain/types';

export async function makeProjectArchive(project:Project):Promise<Blob> {
  const zip=new JSZip();
  zip.file('project.json',JSON.stringify(project));
  return zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:6}});
}

export async function readProjectArchive(file:File):Promise<unknown> {
  if(file.size>150*1024*1024)throw new Error('ملف المشروع أكبر من الحد المسموح');
  const archive=await JSZip.loadAsync(await file.arrayBuffer());
  const entry=archive.file('project.json');
  if(!entry)throw new Error('ملف أَثَر المضغوط غير صالح');
  const data=await entry.async('string');
  if(data.length>200*1024*1024)throw new Error('المشروع بعد فك الضغط كبير جداً');
  return JSON.parse(data) as unknown;
}
