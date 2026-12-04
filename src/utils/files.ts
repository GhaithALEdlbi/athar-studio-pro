import {prepareImage} from './images';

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

export const imageFileToDataUrl = async (file:File):Promise<string> => (await prepareImage(file)).src;

export const mediaFileToDataUrl=async(file:File):Promise<string>=>{
  if(!/^(audio\/(mpeg|ogg|wav|x-wav)|video\/(mp4|webm))$/i.test(file.type))throw new Error('صيغة الصوت أو الفيديو غير مدعومة');
  if(file.size>25*1024*1024)throw new Error('حجم الوسيط يتجاوز 25MB؛ استخدم ملفًا مضغوطًا أصغر');
  return new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)});
};

