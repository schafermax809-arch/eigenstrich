import {PAGE,LAYOUTS,slotsFor,cellAt} from './core.js?v=03';
export async function makeTemplate(mode='full',format='portrait'){
 const layout=LAYOUTS[format]||PAGE,{PDFDocument,StandardFonts,rgb}=globalThis.PDFLib;
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold);
 const slots=slotsFor(mode),pages=Math.ceil(slots.length/layout.slots);pdf.setTitle('Eigenstrich - Goodnotes Standard - '+(mode==='spanish'?'Spanisch Zusatzpaket':mode==='test'?'Testvorlage':'Meine Handschrift'));pdf.setCreator('Eigenstrich 0.3');pdf.setSubject('Eigenstrich ES2 '+format+' '+mode);
 const green=rgb(.09,.30,.26),muted=rgb(.42,.50,.44),guide=rgb(.85,.89,.86),ghost=rgb(.89,.90,.91),left=layout.margin;
 for(let p=0;p<pages;p++){
 const page=pdf.addPage([layout.width,layout.height]),top=layout.height;
 const text=(s,x,y,size=9,color=muted,f=font)=>page.drawText(s,{x,y,size,color,font:f});
 text('eigenstrich.',left,top-33,21,green,bold);text('GOODNOTES STANDARD / '+(format==='landscape'?'QUERFORMAT':'HOCHFORMAT'),left,top-48,7);
 text(mode==='spanish'?'Spanisch - deine Schrift erweitern':mode==='test'?'Dein Strich. Ein kleiner Test.':'Meine Handschrift',left,top-70,13,green,bold);
 text('Schreibe in deiner normalen Groesse. Schwarz und deckend.',left,top-84,8);
 text('Der helle Buchstabe zeigt die Position - deine eigene Form ist willkommen.',left,top-96,7.5);
 const chunk=slots.slice(p*layout.slots,(p+1)*layout.slots);
 for(let i=0;i<chunk.length;i++){const {char,variant}=chunk[i],c=cellAt(i,layout);text(char+' / '+(variant+1),c.x,c.y+c.h+3,7,muted,bold);page.drawRectangle({x:c.x,y:c.y,width:c.w,height:c.h,borderWidth:.4,borderColor:guide});for(const dy of [c.baseline,c.baseline+12,c.baseline+17])page.drawLine({start:{x:c.x+1,y:c.y+dy},end:{x:c.x+c.w-1,y:c.y+dy},thickness:dy===c.baseline?.55:.3,color:guide});const ghostWidth=font.widthOfTextAtSize(char,layout.emSize);text(char,c.x+(c.w-ghostWidth)/2,c.y+c.baseline,layout.emSize,ghost);}
 text('Untere Linie = Grundlinie. Hilfsbuchstaben werden beim Import entfernt.',left,48,7.5);
 text('Als PDF in Originalgroesse exportieren. Nicht zuschneiden oder drehen.',left,36,7.5);
 const code=0xE52000|((mode==='spanish'?1:0)<<10)|((format==='landscape'?1:0)<<9)|((mode==='test'?1:0)<<8)|p;
 for(let bit=0;bit<24;bit++)page.drawRectangle({x:left+bit*3.5,y:16,width:3.5,height:6,color:code&(1<<(23-bit))?rgb(0,0,0):rgb(1,1,1)});
 text('ES2-'+(format==='landscape'?'L':'P')+'-'+(mode==='spanish'?'S':mode==='test'?'T':'F')+'-'+String(p+1).padStart(2,'0'),left+94,17,7);
 text('Seite '+(p+1)+' / '+pages,layout.width-77,17,7.5);
 }
 return pdf.save();
}
export function readMarker(ctx,canvas,layout=PAGE){let code=0;const sx=canvas.width/layout.width,sy=canvas.height/layout.height,old=layout.version===1;for(let bit=0;bit<24;bit++){const px=Math.round((old?38+bit*4:layout.margin+1.75+bit*3.5)*sx),py=Math.round((layout.height-(old?27:19))*sy);const d=ctx.getImageData(px,py,1,1).data;code=(code<<1)|((d[0]+d[1]+d[2])<380?1:0);}if((code&0xfff000)!==(old?0xe51000:0xe52000))return null;if(!old&&!!((code>>9)&1)!==(layout.id==='landscape'))return null;const spanish=!old&&!!(code&(1<<10));if(spanish&&code&(1<<8))return null;const mode=spanish?'spanish':code&(1<<8)?'test':'full',page=code&255;if(page>=Math.ceil(slotsFor(mode).length/layout.slots))return null;return {mode,page,layout};}
