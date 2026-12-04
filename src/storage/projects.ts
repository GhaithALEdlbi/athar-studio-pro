import type {Project, StoredProjectSummary} from '../domain/types';
import {normalizeProject} from '../domain/migrate';

const DB_NAME = 'athar-studio-pro';
const STORE_NAME = 'projects';
const FALLBACK_KEY = 'athar-studio-pro-projects';

const openDatabase = () => new Promise<IDBDatabase>((resolve,reject)=>{
  if (!('indexedDB' in window)) return reject(new Error('IndexedDB غير متاح'));
  const request = indexedDB.open(DB_NAME,1);
  request.onupgradeneeded=()=>{
    if(!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME,{keyPath:'id'});
  };
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
});

const fallbackLoad = (): Project[] => {
  try {
    const values=JSON.parse(localStorage.getItem(FALLBACK_KEY)||'[]') as unknown[];
    return Array.isArray(values)?values.map(normalizeProject):[];
  } catch { return []; }
};

const fallbackSave = (project:Project) => {
  const values=fallbackLoad().filter((item)=>item.id!==project.id);
  values.unshift(project);
  localStorage.setItem(FALLBACK_KEY,JSON.stringify(values));
};

export const saveProject = async (project:Project):Promise<void> => {
  const value={...project,updatedAt:Date.now()};
  try {
    const db=await openDatabase();
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction(STORE_NAME,'readwrite');
      tx.objectStore(STORE_NAME).put(value);
      tx.oncomplete=()=>resolve();
      tx.onerror=()=>reject(tx.error);
    });
    db.close();
  } catch { fallbackSave(value); }
};

export const loadProject = async (id:string):Promise<Project|null> => {
  try {
    const db=await openDatabase();
    const value=await new Promise<unknown>((resolve,reject)=>{
      const tx=db.transaction(STORE_NAME,'readonly');
      const request=tx.objectStore(STORE_NAME).get(id);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    db.close();
    const stored=value?normalizeProject(value):null;
    const fallback=fallbackLoad().find((item)=>item.id===id);
    return fallback&&(!stored||fallback.updatedAt>stored.updatedAt)?fallback:stored;
  } catch { return fallbackLoad().find((item)=>item.id===id)??null; }
};

export const listProjects = async ():Promise<StoredProjectSummary[]> => {
  let projects:Project[]=[];
  try {
    const db=await openDatabase();
    const values=await new Promise<unknown[]>((resolve,reject)=>{
      const tx=db.transaction(STORE_NAME,'readonly');
      const request=tx.objectStore(STORE_NAME).getAll();
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    db.close();
    const combined=new Map(values.map(normalizeProject).map((item)=>[item.id,item]));
    for(const item of fallbackLoad())if(!combined.has(item.id)||item.updatedAt>combined.get(item.id)!.updatedAt)combined.set(item.id,item);
    projects=[...combined.values()];
  } catch { projects=fallbackLoad(); }
  return projects.sort((a,b)=>b.updatedAt-a.updatedAt).map((project)=>({id:project.id,title:project.title,updatedAt:project.updatedAt,slideCount:project.slides.length,themeId:project.themeId}));
};

export const deleteProject = async (id:string):Promise<void> => {
  try {
    const db=await openDatabase();
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction(STORE_NAME,'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete=()=>resolve();
      tx.onerror=()=>reject(tx.error);
    });
    db.close();
    localStorage.setItem(FALLBACK_KEY,JSON.stringify(fallbackLoad().filter((item)=>item.id!==id)));
  } catch {
    localStorage.setItem(FALLBACK_KEY,JSON.stringify(fallbackLoad().filter((item)=>item.id!==id)));
  }
};

export const exportAllProjects = async ():Promise<Project[]> => {
  const summaries=await listProjects();
  const projects=await Promise.all(summaries.map(({id})=>loadProject(id)));
  if(projects.some((project)=>!project))throw new Error('تعذر قراءة أحد المشاريع؛ لم تُنشأ النسخة الاحتياطية');
  return projects as Project[];
};

export const duplicateStoredProject = async (project:Project):Promise<Project> => {
  const copy=structuredClone(project);
  copy.id=crypto.randomUUID?.()??`project-${Date.now()}`;
  copy.title=`${project.title} — نسخة`;
  copy.createdAt=copy.updatedAt=Date.now();
  await saveProject(copy);
  return copy;
};

