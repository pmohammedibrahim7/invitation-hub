import type {Block} from './types';
export const fonts={serif:'Cormorant Garamond Variable',script:'Great Vibes',sans:'Instrument Sans Variable',tamil:'Noto Serif Tamil',arabic:'Amiri'};
export function fontFor(b:Block,text=b.text??''){return /[\u0B80-\u0BFF]/u.test(text)?fonts.tamil:/[\u0600-\u06ff]/u.test(text)?fonts.arabic:fonts[b.font]}
export function wrap(ctx:CanvasRenderingContext2D,text:string,width:number):string[]{
 const lines:string[]=[];
 for(const paragraph of text.split('\n')){if(!paragraph){lines.push('');continue}let line='';for(const word of paragraph.split(/(\s+)/u)){if(ctx.measureText(line+word).width<=width){line+=word;continue}if(line.trim()){lines.push(line.trimEnd());line=''}if(ctx.measureText(word).width<=width){line=word.trimStart();continue}for(const {segment} of new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(word)){if(line&&ctx.measureText(line+segment).width>width){lines.push(line);line=''}line+=segment}}lines.push(line.trimEnd())}return lines;
}
