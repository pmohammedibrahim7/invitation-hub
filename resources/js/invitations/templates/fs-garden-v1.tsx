import {useEffect,useMemo,useRef} from 'react';
import {mountPrayerHeadings} from '../SectionHeading';
import QRCode from 'qrcode';
import type {InvitationRenderData} from './renderer';
import markup from './fs-garden-v1/layout.html?raw';
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/500.css';
import '@fontsource/cinzel/700.css';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/playfair-display/wght-italic.css';
import '@fontsource-variable/plus-jakarta-sans';
import './fs-garden-v1/scoped.css';
const escape=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export default function Garden(data:InvitationRenderData){
 const host=useRef<HTMLDivElement>(null);
 const sections=data.sections??[];
 const events=sections.filter(s=>['event','nikah','walima','reception'].includes(s.type)).slice(0,2);
 const event=(i:number)=>events[i]?.payload??{};
 const format=(date:string,opts:Intl.DateTimeFormatOptions)=>{try{return new Intl.DateTimeFormat('en-GB',{...opts,timeZone:data.timezone??'Asia/Kolkata'}).format(new Date(date))}catch{return ''}};
 const html=useMemo(()=>{
 const date=data.countdownAt??'';
 const tokens:Record<string,string>={GROOM:data.groom,BRIDE:data.bride,GROOM_UPPER:data.groom.toUpperCase(),BRIDE_UPPER:data.bride.toUpperCase(),COUPLE:`${data.groom} & ${data.bride}`,DATE:data.weddingDate,DAY:format(date,{weekday:'long'}),DATE_SHORT:format(date,{day:'2-digit',month:'2-digit',year:'numeric'}).replaceAll('/',' · '),FOOTER:`Created with love for ${data.groom} & ${data.bride}`,BISMILLAH:String(sections.find(s=>s.type==='bismillah')?.payload.arabic??''),MESSAGE:String(sections.find(s=>s.type==='invitation_message')?.payload.message??''),GROOM_BIO:data.groomParents??'',BRIDE_BIO:data.brideParents??'',EVENT_SUMMARY:events.map(s=>`${s.show_name===false?'':s.label??s.type} ${s.payload.time??''}`).join(' & ')};
 for(let i=0;i<2;i++){const e=event(i);const query=[e.venue,e.address].filter(Boolean).join(', ');tokens[`VENUE_${i}`]=String(e.venue??'');tokens[`ADDRESS_${i}`]=String(e.address??'');const clock=String(e.time??'');const parts=clock.split(':').map(Number);tokens[`TIME_${i}`]=data.demo&&i===1?'After Isha':clock&&parts.length===2?`${parts[0]%12||12}:${String(parts[1]).padStart(2,'0')} ${parts[0]>=12?'PM':'AM'}`:clock;tokens[`EVENT_DATE_${i}`]=e.date?format(String(e.date)+'T12:00:00',{day:'numeric',month:'long',year:'numeric',weekday:'long'}):'';tokens[`TITLE_${i}`]=events[i]?.show_name===false?'':String(e.title||(events[i]?.type==='nikah'?'ASAR NIKAH':events[i]?.type.toUpperCase()??''));tokens[`MAP_${i}`]=data.features?.google_maps?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query):'#';tokens[`EMBED_${i}`]=data.features?.google_maps?'https://maps.google.com/maps?q='+encodeURIComponent(query)+'&output=embed':'about:blank';}
 return markup.replace(/\{\{([A-Z_0-9]+)\}\}/g,(_,key)=>escape(tokens[key]??''));
 },[data]);
 useEffect(()=>{
 const root=host.current;if(!root)return;
 const removeHeadings=mountPrayerHeadings(root,sections);
 const hidden:HTMLElement[]=[];
 const hide=(el:HTMLElement|null)=>{if(el&&!el.hidden){el.hidden=true;hidden.push(el)}};
 const feature=(k:string)=>data.features?.[k]!==false;
 if(!sections.some(s=>s.type==='countdown')||!feature('countdown'))hide(root.querySelector('#countdown'));
 if(!sections.some(s=>s.type==='bismillah')&&!sections.some(s=>s.type==='invitation_message'))hide(root.querySelector('#bismillah'));
 if(!events.length)hide(root.querySelector('#events'));
 for(let i=events.length;i<2;i++){hide(root.querySelector('[data-event-card="'+i+'"]'));hide(root.querySelector('[data-map-card="'+i+'"]'))}
 root.querySelectorAll('#events a').forEach(el=>{if(!feature('google_maps'))hide(el as HTMLElement)});
 if(!feature('google_maps')||!events.length)hide(root.querySelector('#location'));
 if(!feature('bismillah'))root.querySelector('#bismillah')?.querySelectorAll('[lang=ar]').forEach(el=>hide(el as HTMLElement));
 // Enhance only sections rendered here; leave other configured sections in the server fallback.
 document.querySelectorAll<HTMLElement>('[data-section-type]').forEach(el=>{if(['bismillah','invitation_message','countdown',...events.map(s=>s.type)].includes(el.dataset.sectionType??''))hide(el)});
 if(feature('parents'))hide(document.querySelector('[data-native-parents]'));
 root.querySelector('[data-action=music]')?.setAttribute('aria-label','Play music');
 const audio=data.musicUrl&&feature('music')?new Audio(data.musicUrl):null;if(audio){audio.loop=true;audio.preload='none'}else hide(root.querySelector('[data-action=music]'));
 const qr=root.querySelector<SVGElement>('#share svg[viewBox="0 0 33 33"]');let alive=true;
 void QRCode.toString(window.location.href,{type:'svg',margin:1,color:{dark:'#4d5d3b',light:'#ffffff'}}).then(svg=>{if(qr&&alive){const holder=document.createElement('div');holder.innerHTML=svg;const next=holder.firstElementChild!;next.setAttribute('width','180');next.setAttribute('height','180');next.setAttribute('role','img');next.setAttribute('aria-label','QR code for this invitation');qr.replaceWith(next)}});
 const form=root.querySelector<HTMLFormElement>('[data-rsvp-form]');
 const native=document.querySelector<HTMLFormElement>('#native-rsvp form');
 const notice=document.createElement('p');notice.setAttribute('role','status');notice.className='text-center';form?.append(notice);
 const rsvpAllowed=data.demo||data.rsvp?.form;
 if(!rsvpAllowed)hide(root.querySelector('#rsvp'));
 if(form){
 if(native&&data.rsvp?.form){const consent=native.querySelector<HTMLInputElement>('[name=privacy_consent]');if(consent?.parentElement)form.prepend(consent.parentElement.cloneNode(true));form.action=native.action;native.querySelectorAll<HTMLInputElement>('input[type=hidden]').forEach(el=>form.append(el.cloneNode(true)));if(data.rsvp.call||data.rsvp.whatsapp||document.querySelector('#native-rsvp .invitation-errors'))hide(native);else hide(document.querySelector('#native-rsvp'))}
 const attending=document.createElement('input');attending.type='hidden';attending.name='attending';attending.value='1';form.append(attending);root.querySelector('[data-action=accept]')?.setAttribute('aria-pressed','true');
 const name=form.querySelector<HTMLInputElement>('[name=guest_name]');if(name){name.dataset.required='true';name.maxLength=160}
 const submit=(e:SubmitEvent)=>{if(data.demo||!native){e.preventDefault();notice.textContent=data.demo?'This is a sample invitation. Your response has not been submitted.':'RSVP is available on the published invitation.'}};
 form.addEventListener('submit',submit);
 }
 let timer=0;const counter=root.querySelector('#countdown h3');const tick=()=>{const remaining=new Date(data.countdownAt??'').getTime()-Date.now();if(!counter||!Number.isFinite(remaining)||remaining<=0)return;let seconds=Math.floor(remaining/1000);const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];counter.innerHTML='<span class="fs-counter">'+values.map((v,i)=>`<span>${v}<small>${['DAYS','HOURS','MINUTES','SECONDS'][i]}</small></span>`).join('')+'</span>'};tick();timer=window.setInterval(tick,1000);
 const copy=async()=>{try{await navigator.clipboard.writeText(window.location.href);const b=root.querySelector('[data-action=copy]');if(b)b.textContent='LINK COPIED'}catch{notice.textContent='Copy this invitation URL from your address bar.'}};
 const click=async(e:MouseEvent)=>{
 const button=(e.target as Element).closest<HTMLElement>('[data-action]');if(!button)return;const action=button.dataset.action;
 if(action==='open')root.querySelector('#bismillah')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 if(action==='music'&&audio){if(audio.paused){try{await audio.play();button.setAttribute('aria-pressed','true');button.setAttribute('aria-label','Pause music')}catch{button.setAttribute('aria-label','Play music')}}else{audio.pause();button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Play music')}}
 if(action==='accept'||action==='decline'){form?.querySelector<HTMLInputElement>('[name=attending]')?.setAttribute('value',action==='accept'?'1':'0');root.querySelectorAll('[data-action=accept],[data-action=decline]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));const guests=form?.querySelector<HTMLSelectElement>('[name=guest_count]');if(guests)guests.disabled=action==='decline'}
 if(action==='copy')await copy();
 if(action==='whatsapp')window.open('https://wa.me/?text='+encodeURIComponent(`${data.groom} & ${data.bride} — ${window.location.href}`),'_blank','noopener,noreferrer');
 if(action==='share'){if(navigator.share){try{await navigator.share({title:`${data.groom} & ${data.bride}`,url:window.location.href})}catch{}}else await copy()}
 if(action?.startsWith('calendar-')){const i=Number(action.slice(-1));const ev=events[i];if(!ev)return;const p=ev.payload;const start=String(p.date??'').replaceAll('-','')+'T'+String(p.time??'12:00').replaceAll(':','')+'00';const url=new URL('https://calendar.google.com/calendar/render');url.search=new URLSearchParams({action:'TEMPLATE',text:`${ev.label??ev.type}: ${data.groom} & ${data.bride}`,dates:`${start}/${new Date(new Date(String(p.date)+'T'+String(p.time??'12:00')+':00Z').getTime()+90*60000).toISOString().replace(/[-:]/g,'').slice(0,15)}`,ctz:data.timezone??'Asia/Kolkata',location:[p.venue,p.address].filter(Boolean).join(', ')}).toString();window.open(url,'_blank','noopener,noreferrer')}
 };
 root.addEventListener('click',click);
 // Reveal entrances while preserving readable content when animation is unavailable.
 const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){(entry.target as HTMLElement).animate([{opacity:.3,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}],{duration:650,easing:'ease-out'});observer.unobserve(entry.target)}}));if(!matchMedia('(prefers-reduced-motion: reduce)').matches)root.querySelectorAll('section>div').forEach(el=>observer.observe(el));
 return()=>{removeHeadings();alive=false;audio?.pause();clearInterval(timer);observer.disconnect();root.removeEventListener('click',click);hidden.forEach(el=>el.hidden=false)};
 },[html]);
 return <div ref={host} className="fs-garden-v1" dangerouslySetInnerHTML={{__html:html}}/>;
}
