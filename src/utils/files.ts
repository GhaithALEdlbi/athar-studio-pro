export const downloadBlob = (name:string,blob:Blob) => {
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};

export const cleanFileName = (value:string) => value.replace(/[\\/:*?"<>|]+/g,'-').trim().slice(0,100)||'athar';

export const readJsonFile = async (file:File):Promise<unknown> => {
  if(file.size>60*1024*1024) throw new Error('حجم الملف يتجاوز 60MB');
  return JSON.parse(await file.text()) as unknown;
};

export const imageFileToDataUrl = async (file:File):Promise<string> => {
  if(!/^image\/(png|jpeg|webp|gif)$/i.test(file.type)) throw new Error('صيغة الصورة غير مدعومة');
  if(file.size>20*1024*1024) throw new Error('حجم الصورة يتجاوز 20MB');
  const raw=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(reader.error);
    reader.readAsDataURL(file);
  });
  if(file.type==='image/gif'||file.size<2*1024*1024) return raw;
  const image=await new Promise<HTMLImageElement>((resolve,reject)=>{
    const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('تعذر قراءة الصورة'));img.src=raw;
  });
  const max=2400;
  const ratio=Math.min(1,max/Math.max(image.naturalWidth,image.naturalHeight));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));
  canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
  canvas.getContext('2d')?.drawImage(image,0,0,canvas.width,canvas.height);
  return canvas.toDataURL(file.type==='image/png'?'image/png':'image/webp',.88);
};

export const mediaFileToDataUrl=async(file:File):Promise<string>=>{
  if(!/^(audio\/(mpeg|ogg|wav|x-wav)|video\/(mp4|webm))$/i.test(file.type))throw new Error('صيغة الصوت أو الفيديو غير مدعومة');
  if(file.size>25*1024*1024)throw new Error('حجم الوسيط يتجاوز 25MB؛ استخدم ملفًا مضغوطًا أصغر');
  return new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)});
};

