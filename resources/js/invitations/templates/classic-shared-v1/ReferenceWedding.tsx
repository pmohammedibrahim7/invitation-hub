import {mountPrayerHeadings} from '../../SectionHeading';
import { useLayoutEffect, useMemo, useRef } from 'react';
import type { InvitationRenderData } from '../renderer';
import { particles } from './particles';
import './icons.css';
import './platform.css';

type Props = { data: InvitationRenderData; markup: string; variant: 'sujjad-v1'|'nabeel-v1'|'tashiq-v1' };
const escape = (v: unknown) => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));

export default function ReferenceWedding({data,markup,variant}: Props) {
    const root = useRef<HTMLDivElement>(null);
    const html = useMemo(()=>{
        const section=(type:string)=>data.sections?.find(s=>s.type===type)?.payload??{};
        const custom=(title:string)=>data.sections?.find(s=>s.type==='custom'&&s.payload.title===title)?.payload.content??'';
        const event=(type:string)=>{
            const p=section(type);const place=[p.venue,p.address].filter(Boolean).join(', ');
            return {time:p.time??data.weddingTime,venue:place,wording:custom(type==='nikah'?'Nikah wording':'Walima wording')||[p.date,p.time,place].filter(Boolean).join(' · ')};
        };
        const calendar=new URL('https://calendar.google.com/calendar/render');
        const date=new Date(data.countdownAt??'');
        const stamp=Number.isFinite(date.getTime())?date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z'):'';
        const end=Number.isFinite(date.getTime())?new Date(date.getTime()+3600000).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z'):'';
        calendar.search=new URLSearchParams({action:'TEMPLATE',text:`The wedding of ${data.groom} & ${data.bride}`,dates:`${stamp}/${end}`,location:[data.venue,data.address].filter(Boolean).join(', ')}).toString();
        const values: Record<string,unknown>={
            groom:data.groom,bride:data.bride,date:Number.isFinite(date.getTime())?date.toLocaleDateString('en-GB',{weekday:'long',day:'2-digit',month:'long',year:'numeric',timeZone:data.timezone??'UTC'}):data.weddingDate,initials:`${data.groom[0]}&${data.bride[0]}`,
            groomDisplay:custom('Groom display name')||data.groom,brideDisplay:custom('Bride display name')||data.bride,
            groomQualification:custom('Groom qualification'),brideQualification:custom('Bride qualification'),hijriDate:custom('Hijri date'),
            bismillah:section('bismillah').arabic,message:section('invitation_message').message,
            prayerArabic:section('dua_1').arabic,prayerMeaning:section('dua_1').meaning,
            nikahTime:event('nikah').time,nikahVenue:event('nikah').venue,nikahWording:event('nikah').wording,
            walimaTime:custom('Walima time label')||event('walima').time,walimaVenue:event('walima').venue,walimaWording:event('walima').wording,
            gentsVenue:custom('Gents venue'),ladiesVenue:custom('Ladies venue'),compliments:(section('best_compliments').names as string[]??[]).join('\n'),
            calendarUrl:calendar.href,mapUrl:data.mapUrl||'#',
        };
        const compliments=(section('best_compliments').names as string[]??[]).map(name=>`<div class="compliment-item"><p class="compliment-name">${escape(name)}</p></div>`).join('');
        return markup.replace(/\{\{(\w+)\}\}/g,(_,key:string)=>key==='compliments'?compliments:escape(values[key]));
    },[data,markup]);

    useLayoutEffect(()=>{
        const host=root.current;if(!host)return;
        const cleanup:Array<()=>void>=[];
        cleanup.push(mountPrayerHeadings(host,data.sections));
        const timers:number[]=[];
        const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
        const get=(id:string)=>host.querySelector<HTMLElement>('#'+id);
        const has=(type:string)=>data.sections?.some(s=>s.type===type)??false;
        host.querySelectorAll<HTMLElement>('[data-section-feature]').forEach(el=>{el.hidden=!has(el.dataset.sectionFeature??'');});
        host.querySelectorAll<HTMLElement>('[data-custom]').forEach(el=>{el.hidden=!data.sections?.some(s=>s.type==='custom'&&s.payload.title===el.dataset.custom);});
        const sourceMaps=host.querySelectorAll<HTMLAnchorElement>('[data-event-map]');
        sourceMaps.forEach((link,index)=>{
            const type=index===0?'nikah':'walima';
            const p=data.sections?.find(s=>s.type===type)?.payload;
            const location=p?[p.venue,p.address].filter(Boolean).join(', '):'';
            const url=location?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`:data.mapUrl;
            link.hidden=!data.features?.google_maps||!url||!has(type);
            if(url)link.href=url;
        });
        host.querySelectorAll<HTMLElement>('[data-event]').forEach(el=>{el.hidden=!has(el.dataset.event??'');});
        // Hide complete event cards/copy groups so disabled events cannot leave a stale heading.
        host.querySelectorAll<HTMLElement>('.event-card').forEach((el,index)=>{el.hidden=!has(index===0?'nikah':'walima');});
        host.querySelectorAll<HTMLElement>('#wedding-date h2').forEach(el=>{
            const name=el.textContent?.trim().toLowerCase();
            if(name==='nikkah'||name==='valima') {const group=el.parentElement;if(group)group.hidden=!has(name==='nikkah'?'nikah':'walima');}
        });
        const handled=['bismillah','invitation_message','dua_1','countdown','nikah','walima',...(variant==='sujjad-v1'?['best_compliments']:[])];
        const handledCustom=['Groom display name','Bride display name','Groom qualification','Bride qualification','Hijri date','Nikah wording','Walima wording','Walima time label','Gents venue','Ladies venue'];
        const seen=new Set<string>();
        const fallback=data.embedded?[]:Array.from(document.querySelectorAll<HTMLElement>('[data-section-type]')).filter(el=>{
            const type=el.dataset.sectionType??'';
            if(type==='custom')return handledCustom.includes(el.querySelector('h2')?.textContent??'');
            if(!handled.includes(type)||seen.has(type))return false;seen.add(type);return true;
        });
        fallback.forEach(el=>{el.hidden=true;});cleanup.push(()=>fallback.forEach(el=>{el.hidden=false;}));
        const musicButton=get('button-music');
        const music=data.musicUrl?new Audio(data.musicUrl):null;
        if(music){music.loop=true;music.preload='none';}
        if(musicButton){musicButton.hidden=!music;musicButton.style.display=music?'':'none';musicButton.setAttribute('aria-label','Play music');}
        const play=async()=>{if(!music)return;try{await music.play();musicButton?.setAttribute('aria-label','Pause music');}catch{musicButton?.setAttribute('aria-label','Music unavailable');}};
        const toggle=()=>{if(music&&!music.paused){music.pause();musicButton?.setAttribute('aria-label','Play music');}else void play();};
        musicButton?.addEventListener('click',toggle);cleanup.push(()=>{musicButton?.removeEventListener('click',toggle);music?.pause();});
        const cover=get('cover-page')??get('welcome');
        if (!data.demo && cover) {
            const initials=`${data.groom[0]}&${data.bride[0]}`;
            const wax=cover.querySelector<HTMLElement>('.waxBtn');
            if(wax){wax.classList.add('personal-monogram');wax.textContent=initials;}
            const image=cover.querySelector<HTMLImageElement>('.img-crop img');
            if(image){const monogram=document.createElement('div');monogram.className='personal-monogram';monogram.textContent=initials;image.replaceWith(monogram);}
        }
        const main=get('main-content')??host.querySelector<HTMLElement>('main');
        const navigation=host.querySelector<HTMLElement>('nav');
        const oldOverflow=document.body.style.overflow;
        let opened=false;
        const focusBefore=document.activeElement as HTMLElement|null;
        const open=()=>{
            if(opened)return;opened=true;
            cover?.classList.add('fade-out');
            if(cover)cover.style.opacity='0';
            main?.classList.remove('hidden'); if(main)main.inert=false;if(navigation)navigation.inert=false;
            host.classList.remove('cover-closed');
            if(!data.embedded){document.body.style.overflow=oldOverflow;window.scrollTo({top:0,behavior:'instant'});}
            timers.push(window.setTimeout(()=>{if(cover)cover.hidden=true;main?.setAttribute('tabindex','-1');main?.focus({preventScroll:true});},reduced?0:750));
            if(!data.embedded)void play();
            if(!reduced&&!data.embedded&&variant!=='sujjad-v1')void import('canvas-confetti').then(({default:burst})=>burst({particleCount:50,spread:70,origin:{y:.6},disableForReducedMotion:true})).catch(()=>{});
        };
        const focusTrap=(event:KeyboardEvent)=>{
            if(opened||data.embedded||!cover)return;
            if(event.key==='Escape'){event.preventDefault();open();return;}
            if(event.key!=='Tab')return;
            const items=Array.from(cover.querySelectorAll<HTMLElement>('button,a[href]')).filter(el=>!el.hidden);
            if(!items.length)return;
            const first=items[0],last=items[items.length-1];
            if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
            else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
        };
        const triggers=host.querySelectorAll<HTMLElement>('[data-open-invitation]');
        triggers.forEach(el=>{el.setAttribute('aria-label','Open invitation');el.addEventListener('click',open);});
        cleanup.push(()=>triggers.forEach(el=>el.removeEventListener('click',open)));
        if(cover&&!data.embedded){
            host.classList.add('cover-closed');document.body.style.overflow='hidden';cover.setAttribute('aria-modal','true');
            if(main)main.inert=true;if(navigation)navigation.inert=true;
            (cover.querySelector('button') as HTMLButtonElement|null)?.focus({preventScroll:true});
            document.addEventListener('keydown',focusTrap);cleanup.push(()=>document.removeEventListener('keydown',focusTrap));
            if(variant==='sujjad-v1')timers.push(window.setTimeout(open,6000));
        }else {open();}
        const revealSelector='[data-aos],.reveal-up,.reveal-left,.reveal-right,.reveal-zoom';
        const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('active','aos-animate');}}),{threshold:.08});
        host.querySelectorAll<HTMLElement>(revealSelector).forEach(el=>{el.classList.add('aos-init');if(reduced||data.embedded)el.classList.add('active','aos-animate');else observer.observe(el);});
        cleanup.push(()=>observer.disconnect());
        host.querySelectorAll<SVGElement>('svg.opacity-50').forEach(svg=>svg.classList.add('animate-love'));
        const zoomDialog=document.createElement('dialog');zoomDialog.className='reference-photo-dialog';
        const close=document.createElement('button');close.type='button';close.textContent='Close photo';
        const photo=document.createElement('img');zoomDialog.append(close,photo);host.append(zoomDialog);
        close.onclick=()=>zoomDialog.close();
        const zoom=host.querySelectorAll<HTMLImageElement>('img[data-zoom]');
        const listeners:Array<()=>void>=[];
        zoom.forEach(image=>{
            image.tabIndex=0;image.setAttribute('role','button');image.setAttribute('aria-label','Enlarge '+(image.alt||'illustration'));
            const show=()=>{photo.src=image.src;photo.alt=image.alt;zoomDialog.showModal();};
            const key=(event:KeyboardEvent)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();show();}};
            image.addEventListener('click',show);image.addEventListener('keydown',key);
            listeners.push(()=>{image.removeEventListener('click',show);image.removeEventListener('keydown',key);});
        });
        cleanup.push(()=>{listeners.forEach(fn=>fn());zoomDialog.close();zoomDialog.remove();});
        const tick=()=>{
            const at=Date.parse(data.countdownAt??'');const seconds=Number.isFinite(at)?Math.max(0,Math.floor((at-Date.now())/1000)):0;
            const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
            const ids=variant==='sujjad-v1'?['days','hours','minutes','seconds']:['day','hour','minute','second'];
            ids.forEach((id,index)=>{const el=get(id);if(el)el.textContent=String(values[index]).padStart(2,'0');});
        };tick();const interval=window.setInterval(tick,1000);cleanup.push(()=>clearInterval(interval));
        if(variant==='sujjad-v1'&&!data.embedded&&!reduced){const canvas=host.querySelector<HTMLCanvasElement>('canvas');if(canvas)cleanup.push(particles(canvas));}
        const navObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)host.querySelectorAll<HTMLAnchorElement>('nav a').forEach(link=>link.classList.toggle('active',link.hash==='#'+entry.target.id));}),{rootMargin:'-20% 0px -50% 0px'});
        host.querySelectorAll('section[id]').forEach(el=>navObserver.observe(el));cleanup.push(()=>navObserver.disconnect());
        return()=>{cleanup.reverse().forEach(fn=>fn());timers.forEach(clearTimeout);if(!data.embedded)document.body.style.overflow=oldOverflow;focusBefore?.focus({preventScroll:true});};
    },[data,variant,html]);
    return <div ref={root} className={`reference-wedding ${variant}${variant==='sujjad-v1'?'':' bootstrap-wedding'}${data.embedded?' reference-embedded':''}`} data-bs-theme="dark" data-theme="dark" dangerouslySetInnerHTML={{__html:html}}/>;
}
