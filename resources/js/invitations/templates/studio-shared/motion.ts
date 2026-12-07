const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (t: number) => t < .5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
const lerp = (a: number,b: number,t: number) => a+(b-a)*t;

function onFrame(callback: () => void) {
    let frame = 0;
    const schedule = () => { if (!frame) frame=requestAnimationFrame(()=>{frame=0;callback();}); };
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    return () => {cancelAnimationFrame(frame);window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
}

export function animateRings(root: HTMLElement, staticView: boolean) {
    const get = (id: string) => root.querySelector<HTMLElement>('#'+id);
    const stage=get('stage'); if(!stage) return ()=>{};
    const letters: HTMLElement[]=[];
    root.querySelectorAll<HTMLElement>('#names .nm').forEach(name=>{
        const text=name.textContent ?? '';name.textContent='';
        for(const char of text){const letter=document.createElement('span');letter.className='l';letter.textContent=char;name.append(letter);letters.push(letter);}
    });
    const amp=root.querySelector<HTMLElement>('#names .amp');
    function render() {
        const area=stage!;const span=area.offsetHeight-innerHeight;
        const p=staticView?1:span>0?clamp(-area.getBoundingClientRect().top/span):1;
        const m=ease(clamp(p/.82));
        const ta=`translate(${lerp(66,149,m)} ${lerp(104,135,m)}) rotate(${lerp(-24,0,m)})`;
        get('gA')?.setAttribute('transform',ta);get('gA2')?.setAttribute('transform',ta);
        get('gB')?.setAttribute('transform',`translate(${lerp(294,211,m)} ${lerp(168,135,m)}) rotate(${lerp(20,0,m)})`);
        const said=get('said');if(said)said.style.transform=`scale(${lerp(1,.52,ease(clamp((p-.04)/.55)))})`;
        const engaged=get('engaged');if(engaged)engaged.style.opacity=String(clamp((p-.45)/.25));
        letters.forEach((letter,index)=>{const opacity=clamp((p-(.5+index*Math.min(.028,.34/Math.max(1,letters.length-1))))/.14);letter.style.opacity=String(opacity);letter.style.transform=`translateY(${(1-opacity)*16}px)`;});
        if(amp){amp.style.opacity=String(clamp((p-.8)/.1));amp.style.transform=`scale(${lerp(.6,1,clamp((p-.8)/.1))})`;}
        const when=get('when');if(when){const o=clamp((p-.86)/.1);when.style.opacity=String(o);when.style.transform=`translateY(${(1-o)*10}px)`;}
        const glints=get('glints');if(glints)glints.style.opacity=String(clamp((p-.84)/.1));
        const cue=get('cue');if(cue){const o=1-clamp(p/.14);cue.style.opacity=String(o);cue.style.visibility=o<.02?'hidden':'visible';}
    }
    const cue=get('cue');
    const advance=()=>window.scrollTo({top:window.scrollY+stage.getBoundingClientRect().top+stage.offsetHeight-innerHeight,behavior:staticView?'auto':'smooth'});
    cue?.addEventListener('click',advance);
    const ticks=get('ticks');
    if(ticks && !ticks.children.length)for(let k=0;k<60;k++){
        const angle=(k*6-90)*Math.PI/180,line=document.createElementNS('http://www.w3.org/2000/svg','line'),r=k%5?74:70;
        for(const [key,value] of Object.entries({x1:Math.cos(angle)*r,y1:Math.sin(angle)*r,x2:Math.cos(angle)*79,y2:Math.sin(angle)*79}))line.setAttribute(key,String(value));
        line.setAttribute('class','tick');ticks.append(line);
    }
    render();const stop=staticView?()=>{}:onFrame(render);
    return ()=>{stop();cue?.removeEventListener('click',advance);};
}

export function animateStory(root: HTMLElement, staticView: boolean) {
    const story=root.querySelector<HTMLElement>('#story'),pin=root.querySelector<HTMLElement>('#pin'),image=root.querySelector<HTMLImageElement>('.journey img');
    if(!story||!pin||!image)return ()=>{};
    const apply=()=>{
        const height=pin.offsetHeight||innerHeight;
        pin.style.setProperty('--journey-pan',`${-Math.max(0,image.offsetHeight-height)}px`);
        const total=Math.max(1,story.offsetHeight-height),p=staticView?1:clamp(-story.getBoundingClientRect().top/total);
        pin.style.setProperty('--p',String(p));pin.style.setProperty('--names',String(clamp((p-.91)/.08)));pin.style.setProperty('--hint',String(1-clamp(p/.12)));
    };
    const layout=()=>{story.style.height=staticView?'100svh':`${Math.round(innerHeight*7.8)}px`;apply();};
    layout();image.addEventListener('load',layout);
    const stop=staticView?()=>{}:onFrame(apply);
    return ()=>{stop();image.removeEventListener('load',layout);};
}
