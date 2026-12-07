import ExternalFrame from '../../privacy/ExternalFrame';
import {mapEmbed} from './eventData';
import {directions} from './eventData';
import {SectionHeading} from '../SectionHeading';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {ArrowDown,ArrowUpRight,CalendarDays,MapPin,Music2,Pause,Share2,Mail} from 'lucide-react';
import type {InvitationRenderData} from './renderer';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/amiri/arabic-400.css';
import './fouzan-jasmine-v1/style.css';

function Blossom({x=0,y=0,scale=1}:{x?:number;y?:number;scale?:number}){
 return <g transform={`translate(${x} ${y}) scale(${scale})`}>{[0,72,144,216,288].map(angle=><ellipse key={angle} cx="0" cy="-11" rx="6.5" ry="13" transform={`rotate(${angle})`} fill="#fffdf4" stroke="#c9c7a2" strokeWidth=".7"/>)}<circle r="4" fill="#bc9a54"/><circle r="1.5" fill="#e8dba6"/></g>;
}
function Jasmine({className=''}:{className?:string}){
 return <svg className={`jv-botanical ${className}`} viewBox="0 0 260 420" fill="none" aria-hidden="true"><path d="M18 423C100 324 39 237 137 130C174 90 187 48 184 0M61 332C130 290 168 251 187 173M104 176C72 122 71 70 100 20M128 148C194 147 215 124 246 74" stroke="#6f8165" strokeWidth="1.5"/>{[[61,326,-45],[83,279,35],[82,243,-35],[102,199,35],[132,139,-25],[163,91,30],[180,47,-30],[155,271,-30],[177,220,35],[89,94,-40],[213,118,-30]].map(([x,y,a],i)=><g key={i} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M0 0C-32-10-32-39 0-55C18-34 16-12 0 0Z" fill={i%2?'#8d9d7e':'#61785a'} opacity=".85"/><path d="M0-3V-48" stroke="#d7dac2" strokeWidth=".8"/></g>)}<Blossom x={99} y={35} scale={1}/><Blossom x={184} y={156} scale={1.1}/><Blossom x={143} y={121} scale={.8}/><Blossom x={240} y={76} scale={.8}/><Blossom x={53} y={273} scale={.75}/><Blossom x={184} y={10} scale={.7}/></svg>;
}
const text=(data:InvitationRenderData,type:string,key:string)=>{const v=data.sections?.find(s=>s.type===type)?.payload[key];return typeof v==='string'?v:''};
function Countdown({date}:{date?:string}){
 const [now,setNow]=useState(Date.now());useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[]);
 const remaining=Date.parse(date??'')-now;
 if(!Number.isFinite(remaining))return null;
 if(remaining<=0)return <p className="jv-arrived">Our celebration has begun.</p>;
 const seconds=Math.floor(remaining/1000);return <div className="jv-clock">{[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].map((value,i)=><div key={i}><strong>{String(value).padStart(2,'0')}</strong><span>{['Days','Hours','Minutes','Seconds'][i]}</span></div>)}</div>;
}
export default function JasmineInvitation(data:InvitationRenderData){
 const [phase,setPhase]=useState<'sealed'|'opening'|'open'>(data.embedded?'open':'sealed');
 const [playing,setPlaying]=useState(false);const [notice,setNotice]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);const hero=useRef<HTMLElement>(null);const audio=useRef<HTMLAudioElement>(null);
 const sections=data.sections??[];const events=sections.filter(s=>['event','nikah','walima','reception'].includes(s.type));
 const monogram=`${data.groom.trim()[0]??''} · ${data.bride.trim()[0]??''}`;
 const enabled=(key:string)=>data.features?.[key]!==false;
 useEffect(()=>{
  if(phase==='open'){dialog.current?.close();return}
  if(dialog.current&&!dialog.current.open){dialog.current.showModal();dialog.current.querySelector<HTMLElement>('#jv-gate-title')?.focus()}const previous=document.body.style.overflow;document.body.style.overflow='hidden';
  return()=>{document.body.style.overflow=previous};
 },[phase]);
 useEffect(()=>{
  if(phase!=='opening')return;
  const timer=setTimeout(()=>{dialog.current?.close();setPhase('open');hero.current?.focus({preventScroll:true})},matchMedia('(prefers-reduced-motion: reduce)').matches?100:3500);
  return()=>clearTimeout(timer);
 },[phase]);
 useEffect(()=>{
  // Keep the server's media, RSVP and unhandled sections as progressive fallbacks.
  if(data.embedded)return;
  const enhanced=Array.from(document.querySelectorAll<HTMLElement>('[data-section-type]')).filter(el=>sections.some(s=>s.type===el.dataset.sectionType));
  if(data.groomParents||data.brideParents){const parents=document.querySelector<HTMLElement>('[data-native-parents]');if(parents)enhanced.push(parents)}
  enhanced.forEach(el=>el.hidden=true);return()=>enhanced.forEach(el=>el.hidden=false);
 },[data]);
 useEffect(()=>()=>audio.current?.pause(),[]);
 const share=async()=>{try{if(navigator.share)await navigator.share({title:`${data.groom} & ${data.bride}`,url:location.href});else{await navigator.clipboard.writeText(location.href);setNotice('Invitation link copied.')}}catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setNotice('Please copy the link from your address bar.')}};
 const toggleMusic=async()=>{if(!audio.current)return;if(audio.current.paused){try{await audio.current.play();setPlaying(true)}catch{setNotice('Tap the music button to try again.')}}else{audio.current.pause();setPlaying(false)}};
 const dateLabel=(date:string)=>{try{return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'))}catch{return date}};
 return <div className={`jasmine-v1 ${data.embedded?'jv-embedded':''}`}>
  <dialog ref={dialog} className={`jv-gate jv-${phase}`} aria-labelledby="jv-gate-title" onCancel={e=>{e.preventDefault();dialog.current?.close();setPhase('open');hero.current?.focus({preventScroll:true})}}>
   <div className="jv-gate-scene"><Jasmine className="jv-gate-branch"/><Jasmine className="jv-gate-branch jv-mirror"/>
    <div className="jv-gate-heading"><span className="jv-kicker">A little envelope. A lifetime of love.</span><h2 id="jv-gate-title" tabIndex={-1}>You are joyfully invited</h2><p>{data.groom} &amp; {data.bride}</p></div>
    <button type="button" className="jv-envelope-button" disabled={phase==='opening'} aria-label="Open the wedding invitation" onClick={()=>setPhase('opening')}>
     <span className="jv-envelope-scene"><span className="jv-envelope-back"/>
      <span className="jv-letter"><span className="jv-letter-rule"/><span className="jv-kicker">The wedding of</span><span className="jv-letter-name">{data.groom}<i>&amp;</i>{data.bride}</span><span className="jv-letter-date">{data.weddingDate}</span><span className="jv-letter-flower">✻</span></span>
      <span className="jv-envelope-pocket"/><span className="jv-envelope-side"/><span className="jv-envelope-flap"/>
      <span className="jv-seal"><span>{monogram}</span><small>with love</small></span>
     </span>
    </button>
    <div className="jv-opening-note" role="status">{phase==='opening'?'Unfolding a beautiful beginning…':'Touch the seal to open'}<span>{phase==='opening'?'Made with love, just for you':data.weddingDate}</span></div>
    {phase==='opening'&&<button className="jv-skip" onClick={()=>{dialog.current?.close();setPhase('open');hero.current?.focus({preventScroll:true})}}>Skip animation</button>}
   </div>
  </dialog>
  <nav className="jv-nav" aria-label="Invitation navigation"><span className="jv-monogram">{monogram}</span><span className="jv-nav-caption">A beautiful beginning</span><button onClick={()=>setPhase('sealed')}><Mail size={15}/><span>Envelope</span></button></nav>
  <section className="jv-hero" ref={hero} tabIndex={-1} aria-label="Wedding invitation">
   <Jasmine className="jv-hero-left"/><Jasmine className="jv-hero-right"/>
   <div className="jv-petals" aria-hidden="true">{Array.from({length:12},(_,i)=><span key={i} style={{'--x':`${(i*29+7)%100}%`,'--delay':`${-i*2.3}s`,'--duration':`${15+i%5*2}s`,'--turn':`${i*41}deg`} as CSSProperties}/>)}</div>
   <div className="jv-hero-paper"><span className="jv-kicker">Together with our families</span>
    <SectionHeading section={sections.find(s=>s.type==='bismillah')}/>{text(data,'bismillah','arabic')&&enabled('bismillah')&&<p className="jv-arabic" lang="ar" dir="rtl">{text(data,'bismillah','arabic')}</p>}
    {text(data,'bismillah','meaning')&&enabled('bismillah')&&<p className="jv-bismillah-meaning">{text(data,'bismillah','meaning')}</p>}<span className="jv-small-flower" aria-hidden="true">✻</span><h1><span>{data.groom}</span><i>&amp;</i><span>{data.bride}</span></h1>
    {text(data,'invitation_message','message')&&enabled('invitation_message')&&<p className="jv-hero-message">{text(data,'invitation_message','message')}</p>}
    <div className="jv-date"><span>Save the date</span><strong>{data.weddingDate}</strong>{data.venue&&<span>{data.venue}</span>}</div>
    {events.length>0&&<a className="jv-text-link" href="#jv-celebrations">Discover the celebration <ArrowDown size={14}/></a>}
   </div>
   <span className="jv-side-note">Rooted in faith · Growing in love</span>
  </section>
  {(data.groomParents||data.brideParents)&&enabled('parents')&&<section className="jv-families jv-section"><span className="jv-kicker">Two hearts, two families</span><h2>A union, beautifully blessed.</h2><div>{data.groomParents&&<p><small>With the blessings of the groom’s family</small>{data.groomParents}</p>}{data.brideParents&&<p><small>With the blessings of the bride’s family</small>{data.brideParents}</p>}</div></section>}
  {sections.some(s=>s.type==='countdown')&&enabled('countdown')&&<section className="jv-countdown jv-section"><span className="jv-kicker">Every moment brings us closer</span><h2>Until our forever begins</h2><Countdown date={data.countdownAt}/></section>}
  {events.length>0&&<section id="jv-celebrations" className="jv-events jv-section"><header><span className="jv-kicker">The days we’ll remember</span><h2>Come, celebrate with us.</h2><p>Your presence will make our joy complete.</p></header><div className="jv-event-grid">{events.map((s,i)=>{const p=s.payload;const query=[p.venue,p.address].filter(Boolean).join(', ');const date=String(p.date??'');const start=date.replaceAll('-','');let end='';if(/^\d{4}-\d{2}-\d{2}$/.test(date)){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+1);end=d.toISOString().slice(0,10).replaceAll('-','')}
   const calendar='https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:`${s.label}: ${data.groom} & ${data.bride}`,dates:`${start}/${end}`,details:`${p.time??''} (${data.timezone??''})`,location:query}).toString();
   return <article className="jv-event" key={s.id}><div className="jv-event-top"><span className="jv-kicker">{String(i+1).padStart(2,'0')} / {s.type==='nikah'?'The sacred union':s.type==='walima'?'The joyful gathering':'The celebration'}</span><span aria-hidden="true">✻</span></div>{s.show_name!==false&&<h3>{String(p.title||(s.type==='nikah'?'Nikah':s.type==='walima'?'Walima':s.label))}</h3>}<div className="jv-event-date"><CalendarDays size={17}/><span>{dateLabel(date)}{p.time&&<small>{String(p.time)}{data.timezone?` · ${data.timezone}`:''}</small>}</span></div><div className="jv-venue"><MapPin size={18}/><div><strong>{String(p.venue??'Venue to be announced')}</strong><p>{String(p.address??'')}</p></div></div><div className="jv-event-links">{end&&<a target="_blank" rel="noopener noreferrer" href={calendar}>Add to calendar <ArrowUpRight size={14}/></a>}{enabled('google_maps')&&query&&<a target="_blank" rel="noopener noreferrer" href={directions(p,query)}>Directions <ArrowUpRight size={14}/></a>}</div>{data.features?.google_maps&&query&&<ExternalFrame title={`${s.label} location`} src={mapEmbed(p,query)} loading="lazy" referrerPolicy="no-referrer" allowFullScreen/>}</article>})}</div></section>}
  {sections.filter(s=>!['bismillah','invitation_message','countdown','nikah','walima','reception'].includes(s.type)).map(s=><section key={s.id} className={`jv-section jv-extra ${s.type.startsWith('dua')?'jv-prayer':''}`}><span className="jv-small-flower" aria-hidden="true">✻</span><SectionHeading section={s}/>{s.payload.arabic&&<p className="jv-arabic" lang="ar" dir="rtl">{String(s.payload.arabic)}</p>}{s.payload.meaning&&<p>{String(s.payload.meaning)}</p>}{s.payload.content&&<p style={{whiteSpace:'pre-line',overflowWrap:'anywhere'}}>{String(s.payload.content)}</p>}{Array.isArray(s.payload.names)&&<ul>{s.payload.names.map((name,i)=><li key={i}>{name}</li>)}</ul>}</section>)}
  <footer className="jv-footer"><span className="jv-kicker">With love &amp; gratitude</span><p>{data.groom} <i>&amp;</i> {data.bride}</p><button className="jv-text-link" onClick={share}>Share our invitation <Share2 size={14}/></button><p className="jv-notice" role="status">{notice}</p><span className="jv-monogram">{monogram}</span></footer>
  {data.musicUrl&&enabled('music')&&<><audio ref={audio} src={data.musicUrl} loop preload="none"/><button className="jv-music" aria-label={playing?'Pause music':'Play music'} aria-pressed={playing} onClick={toggleMusic}>{playing?<Pause size={17}/>:<Music2 size={17}/>}</button></>}
 </div>;
}
