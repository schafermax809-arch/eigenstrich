import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {slotsFor,PAGE,LAYOUTS,BASE_CHARACTERS,CHARACTERS,SPANISH,projectCharacters,layoutForSize,cellAt,traceInk,commandsForVariant} from './dist/core.js';import {makeTemplate,readMarker} from './dist/template.js';import {makeFont} from './dist/font.js';
function umd(file){const mod={exports:{}};vm.runInThisContext('(function(module,exports){'+fs.readFileSync(file,'utf8')+'\n})')(mod,mod.exports);return mod.exports;}
globalThis.PDFLib=umd('dist/vendor/pdf-lib.min.js');globalThis.opentype=umd('dist/vendor/opentype.min.js');globalThis.ImageTracer=umd('dist/vendor/imagetracer.js');
fs.mkdirSync('../qa',{recursive:true});
const full=slotsFor('full'),test=slotsFor('test');assert.equal(test.length,24);assert.equal(new Set(full.map(s=>s.char)).size,94);
const spanish=slotsFor('spanish');assert.equal(spanish.length,96);assert.equal(new Set(spanish.map(s=>s.char)).size,16);assert.equal(CHARACTERS.length,108);assert.equal(new Set(CHARACTERS).size,108);assert.deepEqual(projectCharacters({a:{},ü:{}}),BASE_CHARACTERS);assert.deepEqual(projectCharacters({a:{},ñ:{}}),CHARACTERS);for(const char of SPANISH)assert.equal(spanish.filter(s=>s.char===char).length,6);
for(const layout of Object.values(LAYOUTS)){
 assert.equal(layoutForSize(layout.width,layout.height).id,layout.id);
 for(let i=0;i<layout.slots;i++){const c=cellAt(i,layout);assert(c.x+c.w<layout.width&&c.y>60);}
 const mode='test',page=0,code=layout.version===1?0xe51100:0xe52100|(layout.id==='landscape'?0x200:0);
 const mock={getImageData(x){const bit=Math.round((x-(layout.version===1?38:29.75))/(layout.version===1?4:3.5));return {data:code&(1<<(23-bit))?[0,0,0,255]:[255,255,255,255]};}};
 assert.equal(readMarker(mock,{width:layout.width,height:layout.height},layout)?.mode,mode,'page marker '+layout.id);
}
for(const format of ['portrait','landscape'])for(const mode of ['full','test','spanish']){
 const layout=LAYOUTS[format],bytes=await makeTemplate(mode,format);fs.writeFileSync('../qa/v02-'+format+'-'+mode+'.pdf',bytes);const doc=await PDFLib.PDFDocument.load(bytes);assert.equal(doc.getPageCount(),Math.ceil(slotsFor(mode).length/layout.slots));assert.equal(doc.getPage(0).getWidth(),layout.width);assert.equal(doc.getPage(0).getHeight(),layout.height);
 if(mode==='test'){const helv=await doc.embedFont(PDFLib.StandardFonts.Helvetica);for(let i=0;i<24;i++){const c=cellAt(i,layout),s=test[i];doc.getPage(0).drawText(s.char,{x:c.x+22,y:c.y+c.baseline+Math.sin(i)*.8,size:24+(i%3)*.4,font:helv,color:PDFLib.rgb(0,0,0),rotate:PDFLib.degrees(Math.sin(i)*2)});}fs.writeFileSync('../qa/v02-'+format+'-filled.pdf',await doc.save());}
 if(mode==='spanish'){
  assert.equal(doc.getPageCount(),3);const helv=await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  for(let page=0;page<3;page++){
   const code=0xe52400|(format==='landscape'?0x200:0)|page;
   const mock={getImageData(x){const bit=Math.round((x-29.75)/3.5);return {data:code&(1<<(23-bit))?[0,0,0,255]:[255,255,255,255]};}};
   assert.deepEqual(readMarker(mock,{width:layout.width,height:layout.height},layout),{mode:'spanish',page,layout});
  }
  for(let i=0;i<spanish.length;i++){const c=cellAt(i%layout.slots,layout);doc.getPage(Math.floor(i/layout.slots)).drawText(spanish[i].char,{x:c.x+20,y:c.y+c.baseline,size:24,font:helv,color:PDFLib.rgb(0,0,0)});}
  fs.writeFileSync('../qa/v03-'+format+'-spanish-filled.pdf',await doc.save());
 }
}
// Analytic ring with a detached dot: curves, an open counter and punctuation.
const w=240,h=250,image=new Uint8ClampedArray(w*h*4).fill(255);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=Math.hypot((x-120)/1.1,y-145),dot=Math.hypot(x-120,y-28);if(d>52&&d<63||dot<5){const i=(y*w+x)*4;image[i]=image[i+1]=image[i+2]=0;}}
const v=traceInk(image,w,h,6,{baseline:210,unitsPerPoint:1000/24});assert(v);assert(v.commands.some(c=>c.type==='Q'),'curved ink must produce Bézier segments');assert.equal(v.commands.filter(c=>c.type==='M').length,3,'counter and detached dot retained');assert(v.commands.length<160,'curve fitting removes raster stair steps');
function signedAreas(commands){let areas=[],points=[],current;function close(){if(points.length){let a=0;for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length];a+=p.x*q.y-q.x*p.y;}areas.push(a/2);}points=[];}for(const c of commands){if(c.type==='M'){close();current={x:c.x,y:c.y};points.push(current);}else if(c.type==='L'){current={x:c.x,y:c.y};points.push(current);}else if(c.type==='Q'){const a=current;for(let i=1;i<=12;i++){const t=i/12,u=1-t;points.push({x:u*u*a.x+2*u*t*c.x1+t*t*c.x,y:u*u*a.y+2*u*t*c.y1+t*t*c.y});}current={x:c.x,y:c.y};}else if(c.type==='Z')close();}close();return areas;}
const areas=signedAreas(v.commands);assert(areas.some(a=>a>0)&&areas.some(a=>a<0),'interior counter has opposite winding');const area=cmd=>Math.abs(signedAreas(cmd).reduce((a,b)=>a+b,0));const original=v.ink.data;
assert(area(commandsForVariant(v,25))>area(v.commands)*1.25,'heavier setting expands actual contours');assert(area(commandsForVariant(v,-8))<area(v.commands)*.95,'lighter setting contracts actual contours');assert.equal(v.ink.data,original,'weight adjustments preserve original ink');
const grey=new Uint8ClampedArray(w*h*4).fill(230);for(let i=3;i<grey.length;i+=4)grey[i]=255;assert.equal(traceInk(grey,w,h,6),null,'grey reference letters must not become ink');
// A 17-point capital maps to 708 font units and back to 17pt at 24pt type size.
assert(Math.abs(17*(1000/PAGE.emSize)/1000*24-17)<1e-8,'template and font use the same physical size');
const data={name:'Eigenstrich QA v02',naturalness:35,spacing:40,thickness:0,alternate:true,glyphs:{a:{variants:[v,{...v,width:v.width+10}],scale:100,offset:0}}};const {buffer}=makeFont(data);fs.writeFileSync('../qa/v02-check.otf',new Uint8Array(buffer));const parsed=opentype.parse(buffer);assert(parsed.charToGlyphIndex('a')>0);assert(parsed.tables.gsub.lookups.length===6);assert(parsed.tables.gsub.lookups[0].lookupType===6);assert(parsed.glyphs.length===8);const heavy=makeFont({...data,thickness:25});assert.notDeepEqual(new Uint8Array(heavy.buffer),new Uint8Array(buffer),'weight is encoded in exported font');
const es=makeFont({...data,glyphs:{...data.glyphs,...Object.fromEntries([...SPANISH].map(c=>[c,{variants:[v,{...v,width:v.width+10}],scale:100,offset:0}]))}});const esParsed=opentype.parse(es.buffer);for(const c of 'a'+SPANISH)assert(esParsed.charToGlyphIndex(c)>0,'Spanish Unicode mapping: '+c);assert.equal(es.chars.length,17);assert.equal(esParsed.tables.gsub.lookups.length,6);
const bytes=new Uint8Array(buffer),view=new DataView(buffer);let sum=0;for(let i=0;i<bytes.length;i+=4){let word=0;for(let j=0;j<4;j++)word=word*256+(bytes[i+j]||0);sum=(sum+word)>>>0;}assert.equal(sum,0xb1b0afba,'valid whole-file SFNT checksum');
for(let i=0;i<view.getUint16(4);i++){const record=12+i*16,tag=String.fromCharCode(...bytes.slice(record,record+4)),offset=view.getUint32(record+8),length=view.getUint32(record+12);let total=0;for(let j=0;j<length;j+=4){let word=0;for(let k=0;k<4;k++)word=word*256+(j+k<length&&!(tag==='head'&&j+k>=8&&j+k<12)?bytes[offset+j+k]:0);total=(total+word)>>>0;}assert.equal(total,view.getUint32(record+4),'valid '+tag+' table checksum');}
console.log(JSON.stringify({ok:true,characters:94,pagesPortrait:Math.ceil(full.length/PAGE.slots),pagesLandscape:Math.ceil(full.length/LAYOUTS.landscape.slots),curveCommands:v.commands.length,fontBytes:buffer.byteLength,checks:['Goodnotes dimensions and geometry','both PDF orientations','legacy and new markers','Bézier fitting','counter winding and detached dots','reference exclusion','weight contours and export','font round-trip and calt']}));
