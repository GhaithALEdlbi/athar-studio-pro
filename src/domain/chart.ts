import type {ChartElement} from './types';

const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,(char)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const color=(value:string)=>/^#[0-9a-f]{6}$/i.test(value)?value:'#8b7cff';

export function renderChartSvg(element:ChartElement):string{
  const items=element.items.slice(0,12),max=Math.max(1,...items.map((item)=>item.value)),fg=color(element.textColor);
  const title=`<text x="500" y="60" text-anchor="middle" fill="${fg}" font-size="42" font-weight="700">${esc(element.title)}</text>`;
  let graphic='';
  if(element.chartType==='bar'){
    const gap=16,width=(820-(items.length-1)*gap)/Math.max(items.length,1);
    graphic=`<line x1="90" y1="475" x2="920" y2="475" stroke="${fg}" stroke-opacity=".35" stroke-width="3"/>`+items.map((item,i)=>{const h=item.value/max*310,x=90+i*(width+gap);return `<rect x="${x}" y="${475-h}" width="${width}" height="${h}" rx="12" fill="${color(item.color)}"/><text x="${x+width/2}" y="${460-h}" text-anchor="middle" fill="${fg}" font-size="25">${item.value}</text><text x="${x+width/2}" y="520" text-anchor="middle" fill="${fg}" font-size="25">${esc(item.label)}</text>`}).join('');
  }else if(element.chartType==='line'){
    const points=items.map((item,i)=>({x:items.length===1?500:100+i*800/(items.length-1),y:470-item.value/max*315}));
    graphic=`<line x1="90" y1="470" x2="920" y2="470" stroke="${fg}" stroke-opacity=".35" stroke-width="3"/><polyline points="${points.map((p)=>`${p.x},${p.y}`).join(' ')}" fill="none" stroke="${color(items[0]?.color||'#8b7cff')}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`+points.map((p,i)=>`<circle cx="${p.x}" cy="${p.y}" r="10" fill="${color(items[i].color)}"/><text x="${p.x}" y="${p.y-25}" text-anchor="middle" fill="${fg}" font-size="25">${items[i].value}</text><text x="${p.x}" y="520" text-anchor="middle" fill="${fg}" font-size="24">${esc(items[i].label)}</text>`).join('');
  }else{
    const total=items.reduce((sum,item)=>sum+item.value,0)||1;let angle=-Math.PI/2;
    graphic=items.map((item,i)=>{const span=item.value/total*Math.PI*2,start=angle,end=angle+span;angle=end;const x1=365+Math.cos(start)*175,y1=315+Math.sin(start)*175,x2=365+Math.cos(end)*175,y2=315+Math.sin(end)*175;const path=span>=Math.PI*2-1e-6?`<circle cx="365" cy="315" r="175" fill="${color(item.color)}"/>`:`<path d="M365 315 L${x1} ${y1} A175 175 0 ${span>Math.PI?1:0} 1 ${x2} ${y2} Z" fill="${color(item.color)}"/>`;return path+`<rect x="625" y="${170+i*43}" width="22" height="22" rx="4" fill="${color(item.color)}"/><text x="665" y="${190+i*43}" fill="${fg}" font-size="24">${esc(item.label)} — ${Math.round(item.value/total*100)}%</text>`}).join('');
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 1000 560" role="img" aria-label="${esc(element.title)}" style="font-family:Tahoma,Arial,sans-serif">${title}${graphic}</svg>`;
}
