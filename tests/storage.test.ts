import {beforeEach,describe,expect,it} from 'vitest';
import {createProject} from '../src/domain/factories';
import {deleteProject,exportAllProjects,listProjects,loadProject,saveProject} from '../src/storage/projects';

describe('التخزين المحلي البديل',()=>{
  beforeEach(()=>localStorage.clear());
  it('يحفظ ويستعيد عدة مشاريع ويحذف المشروع المطلوب فقط',async()=>{
    const first=createProject('الأول'),second=createProject('الثاني');
    await saveProject(first);await saveProject(second);
    expect((await loadProject(first.id))?.title).toBe('الأول');
    expect((await exportAllProjects()).map((p)=>p.title).sort()).toEqual(['الأول','الثاني'].sort());
    await deleteProject(first.id);
    expect((await listProjects()).map((p)=>p.id)).toEqual([second.id]);
  });
});
