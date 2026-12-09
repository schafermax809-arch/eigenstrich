export const SPANISH_UPPER='ÁÉÍÓÚÜÑ';
export const SPANISH_LOWER='áéíóúüñ';
export const SPANISH=SPANISH_UPPER+SPANISH_LOWER+'¿¡';
export const UPPER='ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ';
export const LOWER='abcdefghijklmnopqrstuvwxyzäöüß';
export const OTHER='0123456789.,:;!?-–()[]/„“\"\'&%+*=€@#';
export const BASE_CHARACTERS=[...UPPER,...LOWER,...OTHER];
export const SPANISH_EXTRA=[...SPANISH].filter(c=>!BASE_CHARACTERS.includes(c));
export const CHARACTERS=[...BASE_CHARACTERS,...SPANISH_EXTRA];
export function projectCharacters(glyphs){return Object.keys(glyphs).some(c=>SPANISH_EXTRA.includes(c))?CHARACTERS:BASE_CHARACTERS;}
export const FREQUENT='aeinrstoumdhl';
// PDF dimensions are points (1/72 inch), not screen pixels.
export const LAYOUTS={
 portrait:{id:'portrait',version:2,width:455.04,height:588.45,columns:6,rows:7,slots:42,margin:28,top:480,pitchX:67,pitchY:59,cellWidth:59,cellHeight:48,baseline:14,emSize:24},
 landscape:{id:'landscape',version:2,width:650.88,height:406.8,columns:9,rows:4,slots:36,margin:28,top:291,pitchX:67,pitchY:59,cellWidth:59,cellHeight:48,baseline:14,emSize:24},
 legacy:{id:'legacy',version:1,width:595.28,height:841.89,columns:6,rows:8,slots:48,margin:36,top:716,pitchX:88,pitchY:78,cellWidth:80,cellHeight:62,baseline:18,emSize:1000/(700/38)}
};
export const PAGE=LAYOUTS.portrait;
export function layoutForSize(width,height){return Object.values(LAYOUTS).find(l=>Math.abs(width/height-l.width/l.height)<.005);}
export function slotsFor(mode='full'){const chars=mode==='test'?[...'aenm']:mode==='spanish'?[...SPANISH]:BASE_CHARACTERS;return chars.flatMap(char=>Array.from({length:mode==='test'||mode==='spanish'||FREQUENT.includes(char)?6:3},(_,variant)=>({char,variant})));}
export function cellAt(index,layout=PAGE){const row=Math.floor(index/layout.columns),col=index%layout.columns;return {x:layout.margin+col*layout.pitchX,y:layout.top-row*layout.pitchY-layout.cellHeight,w:layout.cellWidth,h:layout.cellHeight,baseline:layout.baseline};}
export function slug(s){return s.normalize('NFKD').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-|-$/g,'')||'Meine-Handschrift';}
export function pathData(commands){return commands.map(c=>c.type==='Z'?'Z':c.type+(['x1','y1','x2','y2','x','y'].filter(k=>c[k]!==undefined).map(k=>Math.round(c[k]*100)/100).join(' '))).join(' ');}
export function transformCommands(commands,fn){return commands.map(c=>{const out={type:c.type};for(const suffix of ['1','2',''])if(c['x'+suffix]!==undefined){const [x,y]=fn(c['x'+suffix],c['y'+suffix]);out['x'+suffix]=x;out['y'+suffix]=y;}return out;});}
export {traceInk,commandsForVariant} from './tracing.js?v=03';
