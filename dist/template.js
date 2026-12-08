import {PAGE,slotsFor,cellAt} from './core.js';
export async function makeTemplate(mode='full'){
 const {PDFDocument,StandardFonts,rgb}=globalThis.PDFLib;
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const slots=slotsFor(mode),pages=Math.ceil(slots.length/PAGE.slots);pdf.setTitle('Eigenstrich - '+(mode==='test'?'Testvorlage':'Meine Handschrift'));pdf.setCreator('Eigenstrich');pdf.setSubject('Eigenstrich ES1 '+mode);
 const green=rgb(.09,.30,.26),muted=rgb(.42,.50,.44),guide=rgb(.83,.88,.84);
 for(let p=0;p<pages;p++){
 const page=pdf.addPage([PAGE.width,PAGE.height]);
 const text=(s,x,y,size=10,color=muted,f=font)=>page.drawText(s,{x,y,size,color,font:f});
 text('eigenstrich.',36,797,25,green,bold);text('DEINE HANDSCHRIFT ZUM TIPPEN',36,776,9);
 text(mode==='test'?'Ein kleiner Test. Dein eigener Strich.':'Meine Handschrift',36,750,16,green,bold);
 text('Schwarzer Stift. Schreibe frei innerhalb der Felder. Leere Felder sind erlaubt.',36,733,9);
 const chunk=slots.slice(p*PAGE.slots,(p+1)*PAGE.slots);
 for(let i=0;i<chunk.length;i++){const {char,variant}=chunk[i],c=cellAt(i);text(char+'   / '+(variant+1),c.x,c.y+c.h+4,9,muted,bold);page.drawRectangle({x:c.x,y:c.y,width:c.w,height:c.h,borderWidth:.5,borderColor:guide});for(const dy of [18,40,56])page.drawLine({start:{x:c.x+1,y:c.y+dy},end:{x:c.x+c.w-1,y:c.y+dy},thickness:dy===18?.65:.35,color:guide});}
 text('Untere Linie = Grundlinie. Kleine Unterschiede in Form und Neigung sind willkommen.',36,70,9);
 text('Als PDF in Originalgroesse exportieren. Seiten nicht zuschneiden oder drehen.',36,55,9);
 // Machine-readable page marker survives flattened exports from note-taking apps.
 const code=0xE51000|((mode==='test'?1:0)<<8)|p;
 for(let bit=0;bit<24;bit++)page.drawRectangle({x:36+bit*4,y:23,width:4,height:8,color:code&(1<<(23-bit))?rgb(0,0,0):rgb(1,1,1)});
 text('ES1-'+(mode==='test'?'T':'F')+'-'+String(p+1).padStart(2,'0'),143,24,8);
 text('Seite '+(p+1)+' / '+pages,495,24,9);
 }
 return pdf.save();
}
export function readMarker(ctx,canvas){let code=0;const sx=canvas.width/PAGE.width,sy=canvas.height/PAGE.height;for(let bit=0;bit<24;bit++){const px=Math.round((38+bit*4)*sx),py=Math.round((PAGE.height-27)*sy);const d=ctx.getImageData(px,py,1,1).data;code=(code<<1)|((d[0]+d[1]+d[2])<380?1:0);}if((code&0xfff000)!==0xe51000)return null;const mode=(code>>8)&15;if(mode>1)return null;const page=code&255;if(page>=Math.ceil(slotsFor(mode?'test':'full').length/PAGE.slots))return null;return {mode:mode?'test':'full',page};}
