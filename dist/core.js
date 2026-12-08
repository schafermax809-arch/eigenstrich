export const UPPER='ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ';
export const LOWER='abcdefghijklmnopqrstuvwxyzäöüß';
export const OTHER='0123456789.,:;!?-–()[]/„“\"\'&%+*=€@#';
export const CHARACTERS=[...UPPER,...LOWER,...OTHER];
export const FREQUENT='aeinrstoumdhl';
export const PAGE={width:595.28,height:841.89,columns:6,rows:8,slots:48};
export function slotsFor(mode='full'){
 const chars=mode==='test'?[...'aenm']:CHARACTERS;
 return chars.flatMap(char=>Array.from({length:mode==='test'||FREQUENT.includes(char)?6:3},(_,variant)=>({char,variant})));
}
export function cellAt(index){const row=Math.floor(index/6),col=index%6;return {x:36+col*88,y:716-row*78-62,w:80,h:62,baseline:18};}
export function slug(s){return s.normalize('NFKD').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'')||'Meine-Handschrift';}
export function pathData(commands){return commands.map(c=>c.type==='Z'?'Z':c.type+(['x1','y1','x2','y2','x','y'].filter(k=>c[k]!==undefined).map(k=>Math.round(c[k]*100)/100).join(' '))).join(' ');}
export function transformCommands(commands,fn){return commands.map(c=>{const out={type:c.type};for(const suffix of ['1','2',''])if(c['x'+suffix]!==undefined){const [x,y]=fn(c['x'+suffix],c['y'+suffix]);out['x'+suffix]=x;out['y'+suffix]=y;}return out;});}
// Trace the actual ink, including interior contours. The shared scale preserves
// relative sizes, dots, descenders and the writer's original baseline.
export function traceInk(image,width,height,renderScale=2){
 const mask=new Uint8Array(width*height);let count=0,minX=width,maxX=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=y*width+x,k=i*4;const r=image[k],g=image[k+1],b=image[k+2];if(image[k+3]>100&&(r+g+b)<450){mask[i]=1;count++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);}}
 if(count<9)return null;
 // Remove isolated raster noise while retaining punctuation and detached dots.
 const seen=new Uint8Array(mask.length);for(let start=0;start<mask.length;start++){if(!mask[start]||seen[start])continue;const component=[start];seen[start]=1;for(let j=0;j<component.length;j++){const i=component[j],x=i%width,y=Math.floor(i/width);for(const n of [x>0?i-1:-1,x<width-1?i+1:-1,y>0?i-width:-1,y<height-1?i+width:-1])if(n>=0&&mask[n]&&!seen[n]){seen[n]=1;component.push(n);}}if(component.length<3)for(const i of component)mask[i]=0;}
 const stride=width+1,edges=new Map();let total=0;
 const add=(x,y,d)=>{const key=y*stride+x;let list=edges.get(key);if(!list)edges.set(key,list=[]);list.push(d);total++;};
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(mask[y*width+x]){if(!y||!mask[(y-1)*width+x])add(x,y,0);if(x===width-1||!mask[y*width+x+1])add(x+1,y,1);if(y===height-1||!mask[(y+1)*width+x])add(x+1,y+1,2);if(!x||!mask[y*width+x-1])add(x,y+1,3);}
 const commands=[],unit=700/38/renderScale;let safety=0;
 while(edges.size){const start=edges.keys().next().value;let key=start,dir=edges.get(key)[0];const pts=[];
 do{const x=key%stride,y=Math.floor(key/stride);pts.push([x,y]);const list=edges.get(key),idx=list.indexOf(dir);if(idx<0)break;list.splice(idx,1);if(!list.length)edges.delete(key);key+=dir===0?1:dir===1?stride:dir===2?-1:-stride;const next=edges.get(key);if(!next)break;dir=[(dir+1)%4,dir,(dir+3)%4,(dir+2)%4].find(d=>next.includes(d));}while(key!==start&&++safety<total+20);
 if(pts.length<4)continue;const simple=[];for(let i=0;i<pts.length;i++){const a=pts[(i+pts.length-1)%pts.length],b=pts[i],c=pts[(i+1)%pts.length];if((b[0]-a[0])*(c[1]-b[1])!==(b[1]-a[1])*(c[0]-b[0]))simple.push(b);}
 for(let i=0;i<simple.length;i++){const [x,y]=simple[i];commands.push({type:i?'L':'M',x:50+(x-minX)*unit,y:(42*renderScale-y)*unit});}commands.push({type:'Z'});
 }
 if(!commands.length)return null;return {commands,width:Math.max(150,Math.round((maxX-minX+1)*unit+110)),enabled:true};
}
