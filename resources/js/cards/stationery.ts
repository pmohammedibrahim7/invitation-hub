import type {CardContent} from './types';

// Original print-style ornaments, drawn in millimetres so exported artwork stays sharp.
function leaf(c:CanvasRenderingContext2D,x:number,y:number,a:number,r:number,filled=false){
 c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-r*.65,-r*.55,-r*.5,-r*1.8,0,-r*2);c.bezierCurveTo(r*.6,-r*1.5,r*.6,-r*.4,0,0);if(filled){c.save();c.globalAlpha=.2;c.fill();c.restore()}c.stroke();c.beginPath();c.moveTo(0,0);c.lineTo(0,-r*1.7);c.stroke();c.restore();
}
function bloom(c:CanvasRenderingContext2D,x:number,y:number,r:number){
 c.save();c.translate(x,y);for(let j=0;j<3;j++){const n=5+j*2,rr=r*(1-j*.24);for(let i=0;i<n;i++){c.save();c.rotate(i*Math.PI*2/n+j*.6);c.beginPath();c.moveTo(0,-rr*.12);c.bezierCurveTo(-rr*.65,-rr*.3,-rr*.7,-rr*.85,0,-rr);c.bezierCurveTo(rr*.7,-rr*.85,rr*.65,-rr*.3,0,-rr*.12);c.stroke();c.restore()}}c.beginPath();c.arc(0,0,r*.12,0,Math.PI*2);c.stroke();c.restore();
}
function sprig(c:CanvasRenderingContext2D,x:number,y:number,a:number,length:number){
 c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(3,-length*.3,-2,-length*.7,0,-length);c.stroke();for(let i=1;i<6;i++){leaf(c,Math.sin(i)*.5,-length*i/6,i%2?-.9:.9,length*.075,true)}c.restore();
}
function flourish(c:CanvasRenderingContext2D,x:number,y:number,a:number){
 c.save();c.translate(x,y);c.rotate(a);for(const flip of [-1,1]){c.save();c.scale(flip,1);c.beginPath();c.moveTo(0,0);c.bezierCurveTo(5,-5,17,-4,16,2);c.bezierCurveTo(15,7,8,5,10,2);c.bezierCurveTo(12,0,14,3,12,4);c.stroke();c.beginPath();c.moveTo(3,-1);c.bezierCurveTo(7,-9,15,-10,22,-7);c.stroke();leaf(c,6,-4,.8,2);c.restore()}c.restore();
}
export const stationeryDecorations=['wildflower','olive-press','lotus-print','heritage','chintz','silk-ribbon'];
export function stationery(c:CanvasRenderingContext2D,d:CardContent):boolean{
 if(!stationeryDecorations.includes(d.decoration))return false;
 const w=d.width_mm,h=d.height_mm;c.save();c.strokeStyle=d.accent;c.fillStyle=d.accent;c.lineWidth=.16;c.lineJoin='round';c.lineCap='round';
 // Two fine rules suggest the inset of a traditional letterpress plate.
 if(d.decoration==='heritage'){
  c.strokeRect(5,5,w-10,h-10);c.strokeRect(6.4,6.4,w-12.8,h-12.8);
  for(const [x,y,a] of [[w/2,11,0],[w/2,h-11,Math.PI]])flourish(c,x,y,a);
  for(const [x,y,a] of [[10,10,-Math.PI/4],[w-10,10,Math.PI/4],[10,h-10,-Math.PI*3/4],[w-10,h-10,Math.PI*3/4]]){c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(-3,0);c.quadraticCurveTo(0,-8,3,0);c.quadraticCurveTo(0,5,-3,0);c.stroke();c.restore()}
 }else if(d.decoration==='olive-press'){
  sprig(c,12,42,-.23,28);sprig(c,w-12,h-42,Math.PI-.23,28);
  for(const [x,y,a] of [[w/2-2,15,-1.2],[w/2+2,15,1.2],[w/2-2,h-12,-1.2],[w/2+2,h-12,1.2]])sprig(c,x,y,a,13);
 }else if(d.decoration==='silk-ribbon'){
  c.save();c.translate(w/2,0);c.scale(.75,.55);c.translate(-w/2,0);c.lineWidth=.25;c.beginPath();c.moveTo(w/2,17);c.bezierCurveTo(w/2-24,2,w/2-19,25,w/2,17);c.bezierCurveTo(w/2+19,25,w/2+24,2,w/2,17);c.moveTo(w/2,17);c.bezierCurveTo(w/2-12,24,w/2-1,31,w/2-11,37);c.moveTo(w/2,17);c.bezierCurveTo(w/2+12,26,w/2+3,32,w/2+13,33);c.stroke();c.beginPath();c.ellipse(w/2,17,1.2,1.7,0,0,Math.PI*2);c.stroke();c.restore();flourish(c,w/2,h-12,Math.PI);
 }else if(d.decoration==='lotus-print'){
  for(const bottom of [false,true]){c.save();c.translate(w/2,bottom?h-9:9);if(bottom)c.rotate(Math.PI);for(let i=-2;i<=2;i++){c.save();c.rotate(i*.32);c.beginPath();c.moveTo(0,9);c.bezierCurveTo(-4,4,-3,-1,0,-3);c.bezierCurveTo(3,0,4,4,0,9);c.stroke();c.restore()}c.beginPath();c.moveTo(-22,9);c.quadraticCurveTo(0,15,22,9);c.stroke();c.restore()}
  for(const x of [8,w-8])for(let y=27;y<h-25;y+=5){c.beginPath();c.arc(x,y,.27,0,Math.PI*2);c.fill()}
 }else{
  const full=d.decoration==='chintz';
  for(const [x,y,flip] of [[10,11,1],[w-10,h-11,-1]]){c.save();c.translate(x,y);c.scale(flip,flip);sprig(c,0,27,-.2,27);sprig(c,0,9,1.2,22);bloom(c,3,4,5);bloom(c,12,8,3.8);bloom(c,2,17,3);leaf(c,13,3,.7,3,true);leaf(c,-2,23,-.8,3,true);c.restore()}
  if(full)for(const [x,y,flip] of [[w-10,11,1],[10,h-11,-1]]){c.save();c.translate(x,y);c.scale(-flip,flip);sprig(c,0,24,-.12,22);bloom(c,2,5,4);bloom(c,1,15,2.5);sprig(c,2,5,1.1,17);c.restore()}
  if(!full){sprig(c,w/2-1,h-12,-1.1,13);sprig(c,w/2+1,h-12,1.1,13)}
 }
 c.restore();return true;
}
