import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
let html=readFileSync(resolve(root,'index.html'),'utf8');
const css=readFileSync(resolve(root,'src/styles.css'),'utf8');
const js=readFileSync(resolve(root,'src/app.js'),'utf8');
html=html.replace('<link rel="stylesheet" href="./src/styles.css"/>',()=>`<style id="athar-bundle">${css.replace(/<\/style/gi,'<\\/style')}</style>`).replace('<script src="./src/app.js" defer></script>',()=>`<script>${js.replace(/<\/script/gi,'<\\/script')}</script>`);
const out=resolve(root,'dist');mkdirSync(out,{recursive:true});writeFileSync(resolve(out,'athar-studio.html'),html,'utf8');console.log('Created dist/athar-studio.html ('+(html.length/1024).toFixed(1)+' KB)');
