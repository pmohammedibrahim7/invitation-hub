export function particles(canvas: HTMLCanvasElement) {
    const ctx=canvas.getContext('2d');if(!ctx)return()=>{};
    let frame=0;
    const resize=()=>{canvas.width=innerWidth;canvas.height=innerHeight;};resize();
    const dots=Array.from({length:innerWidth<600?45:100},()=>({x:Math.random()*canvas.width,y:Math.random()*canvas.height,r:Math.random()*2+.5,dx:Math.random()*.5-.25,dy:Math.random()*.5-.25,opacity:Math.random()*.5+.2,grow:Math.random()>.5}));
    function draw(){if(document.hidden)return;ctx!.clearRect(0,0,canvas.width,canvas.height);for(const p of dots){p.x+=p.dx;p.y+=p.dy;if(p.x<0||p.x>canvas.width)p.dx*=-1;if(p.y<0||p.y>canvas.height)p.dy*=-1;p.opacity+=p.grow?.005:-.005;if(p.opacity>=.8)p.grow=false;if(p.opacity<=.2)p.grow=true;ctx!.fillStyle=`rgba(212,175,55,${p.opacity})`;ctx!.beginPath();ctx!.arc(p.x,p.y,p.r,0,2*Math.PI);ctx!.fill();}frame=requestAnimationFrame(draw);}
    const visible=()=>{cancelAnimationFrame(frame);if(!document.hidden)frame=requestAnimationFrame(draw);};
    frame=requestAnimationFrame(draw);window.addEventListener('resize',resize);document.addEventListener('visibilitychange',visible);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visible);};
}
