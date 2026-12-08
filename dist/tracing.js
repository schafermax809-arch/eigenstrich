// Fit high-resolution ink to quadratic curves. Retain the original mask so
// weight adjustments always start from the unmodified handwriting.
const cache=new WeakMap();
function encode(mask){const bytes=new Uint8Array(Math.ceil(mask.length/8));for(let i=0;i<mask.length;i++)if(mask[i])bytes[i>>3]|=1<<(i&7);let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s);}
function decode(ink){const bytes=atob(ink.data),mask=new Uint8Array(ink.w*ink.h);for(let i=0;i<mask.length;i++)mask[i]=(bytes.charCodeAt(i>>3)>>(i&7))&1;return mask;}
function clean(mask,w,h,minArea){const seen=new Uint8Array(mask.length);let count=0,minX=w,maxX=0;for(let start=0;start<mask.length;start++){if(!mask[start]||seen[start])continue;const component=[start];seen[start]=1;for(let j=0;j<component.length;j++){const i=component[j],x=i%w,y=Math.floor(i/w);for(const n of [x>0?i-1:-1,x<w-1?i+1:-1,y>0?i-w:-1,y<h-1?i+w:-1])if(n>=0&&mask[n]&&!seen[n]){seen[n]=1;component.push(n);}}if(component.length<minArea){for(const i of component)mask[i]=0;}else{count+=component.length;for(const i of component){minX=Math.min(minX,i%w);maxX=Math.max(maxX,i%w);}}}return {count,minX,maxX};}
function distances(mask,w,h,toInk){const d=new Float32Array(mask.length);for(let i=0;i<d.length;i++)d[i]=(!!mask[i]===toInk)?0:1e6;const q=Math.SQRT2;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=d[i];if(x)v=Math.min(v,d[i-1]+1);if(y){v=Math.min(v,d[i-w]+1);if(x)v=Math.min(v,d[i-w-1]+q);if(x<w-1)v=Math.min(v,d[i-w+1]+q);}d[i]=v;}for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let v=d[i];if(x<w-1)v=Math.min(v,d[i+1]+1);if(y<h-1){v=Math.min(v,d[i+w]+1);if(x)v=Math.min(v,d[i+w-1]+q);if(x<w-1)v=Math.min(v,d[i+w+1]+q);}d[i]=v;}return d;}
function weight(mask,w,h,delta){if(!delta)return mask;const d=distances(mask,w,h,delta>0);let radius=Math.abs(delta);if(delta<0){let max=0;for(let i=0;i<d.length;i++)if(mask[i])max=Math.max(max,d[i]);radius=Math.min(radius,max*.65);}const out=new Uint8Array(mask.length);for(let i=0;i<out.length;i++)out[i]=delta>0?(mask[i]||d[i]<=radius?1:0):(mask[i]&&d[i]>radius?1:0);return out;}
function curves(mask,ink){
 const tracer=globalThis.ImageTracer;if(!tracer)throw Error('Die Konturenbibliothek fehlt. Bitte lade die Seite neu.');
 const rgba=new Uint8ClampedArray(mask.length*4);for(let i=0;i<mask.length;i++){const c=mask[i]?0:255;rgba[i*4]=rgba[i*4+1]=rgba[i*4+2]=c;rgba[i*4+3]=255;}
 const traced=tracer.imagedataToTracedata({width:ink.w,height:ink.h,data:rgba},{ltres:.8,qtres:.8,pathomit:4,rightangleenhance:false,colorsampling:0,colorquantcycles:1,numberofcolors:2,layering:0,blurradius:0,pal:[{r:0,g:0,b:0,a:255},{r:255,g:255,b:255,a:255}]});
 const commands=[],xy=(x,y)=>({x:ink.originX+x*ink.unit,y:ink.baseline-y*ink.unit});
 const append=(path,reverse=false)=>{const s=path.segments;if(!s.length)return;const last=s[s.length-1];commands.push({type:'M',...xy(reverse?(last.x3??last.x2):s[0].x1,reverse?(last.y3??last.y2):s[0].y1)});for(let i=0;i<s.length;i++){const seg=s[reverse?s.length-1-i:i];if(seg.type==='Q'){const control=xy(seg.x2,seg.y2),end=xy(reverse?seg.x1:seg.x3,reverse?seg.y1:seg.y3);commands.push({type:'Q',x1:control.x,y1:control.y,...end});}else commands.push({type:'L',...xy(reverse?seg.x1:seg.x2,reverse?seg.y1:seg.y2)});}commands.push({type:'Z'});};
 const layer=traced.layers[0]||[];for(const p of layer)if(!p.isholepath){append(p);for(const i of p.holechildren)append(layer[i],true);}return commands;
}
export function traceInk(image,width,height,renderScale=6,options={}){
 const raw=new Uint8Array(width*height);for(let i=0;i<raw.length;i++){const k=i*4;raw[i]=image[k+3]>100&&(image[k]+image[k+1]+image[k+2])<450?1:0;}
 const {count,minX,maxX}=clean(raw,width,height,Math.max(3,Math.round(renderScale*.6)));if(count<Math.max(6,renderScale))return null;
 const unit=(options.unitsPerPoint??700/38)/renderScale,pad=12,w=width+pad*2,h=height+pad*2,mask=new Uint8Array(w*h);for(let y=0;y<height;y++)mask.set(raw.subarray(y*width,(y+1)*width),(y+pad)*w+pad);
 const ink={w,h,unit,originX:50-(minX+pad)*unit,baseline:((options.baseline??42*renderScale)+pad)*unit,data:encode(mask)};
 const commands=curves(mask,ink);if(!commands.length)return null;return {commands,width:Math.max(150,Math.round((maxX-minX+1)*unit+110)),enabled:true,ink,quality:2};
}
function legacyInk(v){
 if(typeof document==='undefined')return null;
 const points=v.commands.filter(c=>c.x!==undefined);if(!points.length)return null;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const c of points)for(const suffix of ['1','2',''])if(c['x'+suffix]!==undefined){minX=Math.min(minX,c['x'+suffix]);maxX=Math.max(maxX,c['x'+suffix]);minY=Math.min(minY,c['y'+suffix]);maxY=Math.max(maxY,c['y'+suffix]);}
 const unit=4,margin=60,w=Math.ceil((maxX-minX+margin*2)/unit),h=Math.ceil((maxY-minY+margin*2)/unit);if(w>1400||h>1400)return null;
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.setTransform(1/unit,0,0,-1/unit,(margin-minX)/unit,(maxY+margin)/unit);ctx.fillStyle='#000';ctx.beginPath();for(const c of v.commands){if(c.type==='M')ctx.moveTo(c.x,c.y);else if(c.type==='L')ctx.lineTo(c.x,c.y);else if(c.type==='Q')ctx.quadraticCurveTo(c.x1,c.y1,c.x,c.y);else if(c.type==='C')ctx.bezierCurveTo(c.x1,c.y1,c.x2,c.y2,c.x,c.y);else ctx.closePath();}ctx.fill();const rgba=ctx.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h);for(let i=0;i<mask.length;i++)mask[i]=rgba[i*4]<150?1:0;return {w,h,unit,originX:minX-margin,baseline:maxY+margin,data:encode(mask)};
}
export function commandsForVariant(v,thickness=0){
 if(!thickness&&v.quality===2)return v.commands;
 if(!thickness&&!v.ink&&v.commands.some(c=>c.type==='Q'||c.type==='C'))return v.commands;
 let entry=cache.get(v);if(!entry){entry={ink:v.ink||legacyInk(v),results:new Map()};cache.set(v,entry);}if(!entry.ink)return v.commands;
 if(!entry.results.has(thickness)){const ink=entry.ink,mask=weight(decode(ink),ink.w,ink.h,thickness/ink.unit),result=curves(mask,ink);if(entry.results.size>=4)entry.results.delete(entry.results.keys().next().value);entry.results.set(thickness,result.length?result:v.commands);}return entry.results.get(thickness);
}
