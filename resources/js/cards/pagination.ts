import type {Block,CardContent} from './types';
import {fontFor,fonts,wrap} from './text';
export const MAX_CARD_PAGES=30;
export type TextColumn={lines:string[];lineHeight:number;family:string;width:number;left:number};
export type Fragment={kind:'text'|'photo';block:Block;y:number;height:number;columns?:TextColumn[]};
export type CardPage={fragments:Fragment[];used_mm:number};
export function blockFont(b:Block,family:string){return `${b.italic?'italic ':''}${b.bold?'600 ':'400 '}${b.size*.352778}px "${family}"`}
export function paginateCard(ctx:CanvasRenderingContext2D,d:CardContent):CardPage[]{
 const m=d.margins,width=d.width_mm-m.left-m.right,capacity=d.height_mm-m.top-m.bottom;
 if(!Number.isFinite(width)||!Number.isFinite(capacity)||width<20||capacity<20)throw new Error('Increase the usable page area before previewing.');
 const pages:CardPage[]=[{fragments:[],used_mm:0}];let y=0;
 const current=()=>pages[pages.length-1];const next=()=>{if(!current().fragments.length){y=0;return}if(pages.length>=MAX_CARD_PAGES)throw new Error(`This card exceeds ${MAX_CARD_PAGES} pages. Reduce text or font sizes, or create another card document.`);current().used_mm=y;pages.push({fragments:[],used_mm:0});y=0};
 for(const block of d.blocks.filter(b=>b.visible)){
  if(block.page_break_before)next();
  if(block.image_id||block.right_image_id||block.photo_role||block.image_layout){const height=Math.min(block.image_height,capacity);if(y+height>capacity+.001)next();current().fragments.push({kind:'photo',block,y:m.top+y,height});y=Math.min(capacity,y+height+block.gap);continue}
  const colWidth=block.columns===2?(width-6)/2:width;
  let columns:TextColumn[]=Array.from({length:block.columns},(_,i)=>{const value=(i?block.right_text:block.text)??'',family=fontFor(block,value);ctx.font=blockFont(block,family);return {lines:wrap(ctx,value,colWidth),lineHeight:block.size*.352778*(family===fonts.arabic?1.7:1.25),family,width:colWidth,left:m.left+i*(colWidth+6)}});
  const total=Math.max(...columns.map(c=>c.lines.length*c.lineHeight));
  if(block.keep_together!==false&&total<=capacity&&y+total>capacity+.001)next();
  while(columns.some(c=>c.lines.length)){
   const minimum=Math.max(...columns.filter(c=>c.lines.length).map(c=>c.lineHeight));if(capacity-y<minimum-.001)next();
   const piece=columns.map(c=>({...c,lines:c.lines.slice(0,Math.max(0,Math.floor((capacity-y+.001)/c.lineHeight)))}));
   const height=Math.max(...piece.map(c=>c.lines.length*c.lineHeight));if(!height)throw new Error('A text line is taller than the page. Reduce the font size.');
   current().fragments.push({kind:'text',block,y:m.top+y,height,columns:piece});y+=height;
   columns=columns.map((c,i)=>({...c,lines:c.lines.slice(piece[i].lines.length)}));if(columns.some(c=>c.lines.length))next();
  }y=Math.min(capacity,y+block.gap);
 }current().used_mm=y;return pages;
}
