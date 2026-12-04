export const IMAGE_ACCEPT = '.png,.jpg,.jpeg,.webp,.gif,.avif,.bmp,image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp';
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export interface PreparedImage {src:string;name:string;width:number;height:number;bytes:number}

export function detectImageType(bytes:Uint8Array):string|null {
  const ascii=(start:number,length:number)=>String.fromCharCode(...bytes.slice(start,start+length));
  if(bytes[0]===137&&ascii(1,3)==='PNG'&&bytes[4]===13&&bytes[5]===10)return 'image/png';
  if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
  if(['GIF87a','GIF89a'].includes(ascii(0,6)))return 'image/gif';
  if(ascii(0,4)==='RIFF'&&ascii(8,4)==='WEBP')return 'image/webp';
  if(ascii(0,2)==='BM')return 'image/bmp';
  if(ascii(4,4)==='ftyp'&&/avif|avis/.test(ascii(8,40)))return 'image/avif';
  return null;
}

function readBlob(blob:Blob,kind:'data'|'bytes'):Promise<string|ArrayBuffer> {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result as string|ArrayBuffer);
    reader.onerror=()=>reject(new Error('تعذرت قراءة الملف؛ حاول اختياره من جديد'));
    reader.onabort=()=>reject(new Error('أُلغي استيراد الصورة'));
    if(kind==='data')reader.readAsDataURL(blob);else reader.readAsArrayBuffer(blob);
  });
}

export function decodeImage(src:string):Promise<HTMLImageElement> {
  return new Promise((resolve,reject)=>{
    const image=new Image();
    const finish=(error?:Error)=>{clearTimeout(timer);image.onload=null;image.onerror=null;if(error)reject(error);else resolve(image)};
    const timer=setTimeout(()=>{image.src='';finish(new Error('استغرقت قراءة الصورة وقتاً طويلاً؛ جرّب ملفاً أصغر'))},20000);
    image.onload=()=>image.naturalWidth&&image.naturalHeight?finish():finish(new Error('أبعاد الصورة غير صالحة'));
    image.onerror=()=>finish(new Error('تعذر فتح الصورة؛ قد يكون الملف تالفاً أو الصيغة غير مدعومة في متصفحك'));
    image.src=src;
  });
}

export async function prepareImage(file:File):Promise<PreparedImage> {
  if(!file.size)throw new Error('ملف الصورة فارغ');
  if(file.size>MAX_IMAGE_BYTES)throw new Error('حجم الصورة يتجاوز 20MB؛ اختر نسخة أصغر');
  const bytes=new Uint8Array(await readBlob(file.slice(0,64),'bytes') as ArrayBuffer);
  const type=detectImageType(bytes);
  if(!type)throw new Error('اختر صورة PNG أو JPG أو WebP أو GIF أو AVIF أو BMP');
  const raw=await readBlob(new Blob([file],{type}),'data') as string;
  const image=await decodeImage(raw);
  const width=image.naturalWidth,height=image.naturalHeight;
  if(width*height>48_000_000)throw new Error('أبعاد الصورة كبيرة جداً؛ استخدم نسخة لا تتجاوز 48 مليون بكسل');
  let src=raw;
  const convert=type==='image/avif'||type==='image/bmp';
  if(type!=='image/gif'&&(convert||Math.max(width,height)>2560||file.size>2*1024*1024)){
    const ratio=Math.min(1,2560/Math.max(width,height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
    const context=canvas.getContext('2d');
    if(!context)throw new Error('تعذرت معالجة الصورة في هذا المتصفح');
    context.drawImage(image,0,0,canvas.width,canvas.height);
    const optimized=canvas.toDataURL(type==='image/png'?'image/png':type==='image/jpeg'?'image/jpeg':'image/webp',.9);
    if(!/^data:image\/(png|jpeg|webp);base64,/.test(optimized))throw new Error('تعذر تضمين الصورة؛ أعد المحاولة');
    if(convert||optimized.length<raw.length)src=optimized;
  }
  return {src,name:file.name||'صورة من الحافظة',width,height,bytes:Math.floor((src.length-src.indexOf(',')-1)*3/4)};
}

export async function imageFromUrl(value:string):Promise<File> {
  const input=value.trim();
  if(input.length>MAX_IMAGE_BYTES*1.4)throw new Error('حجم الصورة يتجاوز 20MB');
  let url:URL;
  try{url=new URL(input)}catch{throw new Error('أدخل رابطاً مباشراً لملف صورة')}
  const data=/^data:image\/(png|jpeg|webp|gif|avif|bmp);base64,/i.test(input);
  if(!['http:','https:'].includes(url.protocol)&&!data)throw new Error('استخدم رابط صورة يبدأ بـ https:// أو http://');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
  try{
    const response=await fetch(input,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw new Error('تعذر تنزيل الصورة من هذا الرابط');
    if(Number(response.headers.get('content-length'))>MAX_IMAGE_BYTES)throw new Error('حجم الصورة يتجاوز 20MB');
    const reader=response.body?.getReader();
    let blob:Blob;
    if(reader){
      const chunks:Uint8Array<ArrayBuffer>[]=[];let total=0;
      try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_IMAGE_BYTES){await reader.cancel();throw new Error('حجم الصورة يتجاوز 20MB')}chunks.push(new Uint8Array(value))}}
      finally{reader.releaseLock()}
      blob=new Blob(chunks,{type:response.headers.get('content-type')||''});
    }else blob=await response.blob();
    if(blob.size>MAX_IMAGE_BYTES)throw new Error('حجم الصورة يتجاوز 20MB');
    let name='صورة من رابط';
    if(!data){try{name=decodeURIComponent(url.pathname.split('/').pop()||name)}catch{/* Keep a readable fallback. */}}
    return new File([blob],name,{type:blob.type});
  }catch(error){
    if(error instanceof TypeError||controller.signal.aborted)throw new Error('تعذر جلب الصورة؛ قد يمنع الموقع الاستيراد المباشر. نزّلها إلى جهازك ثم اسحبها إلى أَثَر');
    throw error;
  }finally{clearTimeout(timer)}
}

/** Read clipboard/drop data while the browser still grants access to it. */
export function imageTransferSources(transfer:DataTransfer):Array<File|string> {
  const files=Array.from(transfer.files||[]);
  if(files.length)return files;
  const items=Array.from(transfer.items||[]).filter((item)=>item.kind==='file').map((item)=>item.getAsFile()).filter((file):file is File=>!!file);
  if(items.length)return items;
  const html=transfer.getData('text/html');
  if(html){const doc=new DOMParser().parseFromString(html,'text/html');const src=doc.querySelector('img')?.getAttribute('src');if(src)return [src]}
  const uri=transfer.getData('text/uri-list').split(/\r?\n/).find((line)=>line.trim()&&!line.startsWith('#'));
  return uri?[uri.trim()]:[];
}
