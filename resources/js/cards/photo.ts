import type {Block,CardContent} from './types';
function frame(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,shape:string){
 c.beginPath();if(shape==='circle'||shape==='oval')c.ellipse(x+w/2,y+h/2,shape==='circle'?Math.min(w,h)/2:w/2,shape==='circle'?Math.min(w,h)/2:h/2,0,0,Math.PI*2);
 else if(shape==='arch'){const r=Math.min(w/2,h/2);c.moveTo(x,y+h);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+w/2,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h);c.closePath()}
 else c.roundRect(x,y,w,h,shape==='rounded'?Math.min(4,w/8):0);
}
export function photo(c:CanvasRenderingContext2D,d:CardContent,b:Block,x:number,y:number,w:number,h:number,id:string|null|undefined,role:string,images:Map<string,CanvasImageSource>|undefined,warnings:string[]){
 const shape=b.image_shape??'rectangle';let px=x,py=y,pw=w,ph=h;
 if(shape==='circle'){const diameter=Math.min(w,h);px+=(w-diameter)/2;py+=(h-diameter)/2;pw=diameter;ph=diameter;}
 if(shape==='polaroid'){c.save();c.fillStyle='#fffdf7';c.shadowColor='#00000026';c.shadowBlur=2;c.shadowOffsetY=1;c.fillRect(x,y,w,h);c.restore();px+=2;py+=2;pw-=4;ph-=8}
 const image=id?images?.get(id):images?.get('sample:portraits');const sampled=!id&&!!image;if(id&&!image)warnings.push('An attached photo could not be loaded.');c.save();frame(c,px,py,pw,ph,shape);c.clip();
 if(image){const source=image as {width:number;height:number;naturalWidth?:number;naturalHeight?:number};const fullWidth=source.naturalWidth||source.width,iw=sampled&&role!=='couple'?fullWidth/2:fullWidth,offset=sampled&&role==='groom'?iw:0,ih=source.naturalHeight||source.height;if(b.image_fit==='contain'){c.fillStyle=d.background;c.fillRect(px,py,pw,ph);const scale=Math.min(pw/iw,ph/ih);c.drawImage(image,offset,0,iw,ih,px+(pw-iw*scale)/2,py+(ph-ih*scale)/2,iw*scale,ih*scale)}else{const scale=Math.max(pw/iw,ph/ih),sw=pw/scale,sh=ph/scale;const sx=(iw-sw)*(b.image_x??50)/100,sy=(ih-sh)*(sampled?8:(b.image_y??50))/100;c.drawImage(image,offset+sx,sy,sw,sh,px,py,pw,ph)}}
 else{c.fillStyle=d.background;c.fillRect(px,py,pw,ph);c.save();c.globalAlpha=.06;c.fillStyle=d.accent;c.fillRect(px,py,pw,ph);c.restore();c.strokeStyle=d.accent;c.lineWidth=.16;const cx=px+pw/2,cy=py+ph/2;c.beginPath();c.moveTo(cx-3,cy-3);c.lineTo(cx+3,cy+3);c.moveTo(cx+3,cy-3);c.lineTo(cx-3,cy+3);c.stroke();c.fillStyle=d.ink;c.textAlign='center';c.textBaseline='middle';c.font='2px "Instrument Sans Variable"';c.fillText(role==='couple'?'YOUR PHOTOGRAPH':role==='bride'?'BRIDE PHOTOGRAPH':'GROOM PHOTOGRAPH',cx,cy+7)}
 c.restore();c.save();c.strokeStyle=d.accent;c.lineWidth=.3;frame(c,px,py,pw,ph,shape);c.stroke();if(shape==='polaroid'){c.fillStyle=d.ink;c.font='2.7px "Instrument Sans Variable"';c.textAlign='center';c.fillText(role==='couple'?'Our favourite story':role[0].toUpperCase()+role.slice(1),x+w/2,y+h-2.2)}c.restore();
}
