import type {MapElement,MapNode} from './types';

const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,(char)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const color=(value:string)=>/^#[0-9a-f]{6}$/i.test(value)?value:'#8b7cff';
const label=(value:string)=>value.length>22?`${value.slice(0,21)}…`:value;

export function renderMapSvg(element:MapElement):string{
  const nodes=element.nodes.slice(0,20),fg=color(element.textColor),positions=new Map<string,{x:number;y:number}>();
  const roots=nodes.filter((node)=>!node.parentId||!nodes.some((item)=>item.id===node.parentId));
  const useTree=element.mapType==='tree'||nodes.length>8;
  if(useTree){
    const level=(node:MapNode,depth:number,seen:Set<string>)=>{if(depth>3||seen.has(node.id))return;seen.add(node.id);const siblings=nodes.filter((item)=>item.parentId===node.parentId),index=siblings.findIndex((item)=>item.id===node.id),parent=node.parentId?positions.get(node.parentId):null;const center=parent?.x??500,spread=parent?Math.min(290,780/Math.max(1,roots.length)):820;const x=roots.includes(node)?100+(roots.indexOf(node)+.5)*800/roots.length:center-spread/2+(index+.5)*spread/siblings.length;positions.set(node.id,{x,y:190+depth*140});nodes.filter((item)=>item.parentId===node.id).forEach((child)=>level(child,depth+1,new Set(seen)))};
    roots.forEach((root)=>level(root,0,new Set()));
  }else{
    roots.forEach((root,index)=>{const angle=-Math.PI/2+index*2*Math.PI/roots.length,position={x:500+Math.cos(angle)*280,y:315+Math.sin(angle)*205};positions.set(root.id,position);const children=nodes.filter((node)=>node.parentId===root.id);children.forEach((child,j)=>{const offset=(j-(children.length-1)/2)*.22;positions.set(child.id,{x:500+Math.cos(angle+offset)*420,y:315+Math.sin(angle+offset)*285})})});
  }
  const rootPos=useTree?{x:500,y:65}:{x:500,y:315};
  const links=nodes.map((node)=>{const to=positions.get(node.id);if(!to)return'';const from=node.parentId?positions.get(node.parentId):rootPos;return from?`<path d="M${from.x} ${from.y} L${to.x} ${to.y}" fill="none" stroke="${color(node.color)}" stroke-width="4" stroke-opacity=".7"/>`:''}).join('');
  const cards=nodes.map((node)=>{const pos=positions.get(node.id);if(!pos)return'';return `<rect x="${pos.x-90}" y="${pos.y-31}" width="180" height="62" rx="17" fill="${color(node.color)}"/><text x="${pos.x}" y="${pos.y+8}" text-anchor="middle" fill="#142035" font-size="21" font-weight="700">${esc(label(node.label))}</text>`}).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 1000 630" role="img" aria-label="${esc(element.title)}" style="font-family:Tahoma,Arial,sans-serif">${links}<rect x="${rootPos.x-155}" y="${rootPos.y-44}" width="310" height="88" rx="28" fill="${fg}"/><text x="${rootPos.x}" y="${rootPos.y+10}" text-anchor="middle" fill="#15213a" font-size="27" font-weight="700">${esc(label(element.title))}</text>${cards}</svg>`;
}
