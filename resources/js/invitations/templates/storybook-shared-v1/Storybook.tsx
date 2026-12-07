import ExternalFrame from '../../../privacy/ExternalFrame';
import {eventRun} from '../eventData';
import {useEffect,useRef,useState,type CSSProperties,type MouseEvent} from 'react';
import {MailOpen,Share2,Play,ChevronDown} from 'lucide-react';
import type {InvitationRenderData} from '../renderer';
import {SectionHeading} from '../../SectionHeading';
import {MusicButton} from '../../MusicButton';
import {Scene,KeyArt,Feather,Rosette,FacelessCouple,type StoryDesign} from './Artwork';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource/great-vibes';
import '@fontsource/tenor-sans';
import '@fontsource/amiri/arabic-400.css';
import './style.css';
import './layouts.css';
import {Celebrations} from './Celebrations';

const settings={heirloom:{name:'Gilded Heirloom',theme:'ivory',entry:'A key to our forever.',hint:'Touch the key to open',line:'A promise, to have and to hold.'},swan:{name:'Swan & Silk',theme:'indigo',entry:'Love, softly unfolding.',hint:'Touch the feather to open',line:'Two hearts. One beautiful journey.'},pearl:{name:'Pearl of the Crescent',theme:'ivory',entry:'Beneath a pearl-lit sky.',hint:'Open the crescent seal',line:'In faith, in love, in every tomorrow.'},andalus:{name:'Layali Andalus',theme:'marigold',entry:'A doorway to a new beginning.',hint:'Open the carved doors',line:'A garden of joy. A lifetime of togetherness.'},qamar:{name:'Qamar & Copper',theme:'emerald',entry:'Written beneath the same moon.',hint:'Touch the star to open',line:'A blessed beginning, beneath the stars.'}};
export const palettes={ivory:{ink:'#76633f',gold:'#b39a66',paper:'#fbf7ee',soft:'#e9e0cd'},indigo:{ink:'#4c647d',gold:'#91a7b8',paper:'#f8fbfd',soft:'#dae7ef'},rose:{ink:'#80515a',gold:'#bd967f',paper:'#fff7f3',soft:'#efddd5'},emerald:{ink:'#234b40',gold:'#bfa16a',paper:'#f7f7ed',soft:'#dee8db'},wine:{ink:'#622d40',gold:'#bd966e',paper:'#fdf4ef',soft:'#ead5d3'},marigold:{ink:'#875336',gold:'#bb864e',paper:'#fcf1dd',soft:'#ebd4b6'}};
type Payload=Record<string,string|string[]>;
const text=(p:Payload,k:string,fallback='')=>typeof p[k]==='string'?String(p[k]):fallback;
const eventTypes=['event','nikah','walima','reception'];
function Countdown({date}:{date?:string}){
 const [now,setNow]=useState(Date.now());useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[]);
 const target=Date.parse(date??''),left=Math.max(0,Math.floor((target-now)/1000));if(!Number.isFinite(target))return <p>Our date will be announced soon.</p>;
 if(!left)return <p>Our celebration has begun.</p>;
 return <div className="sb-clock" role="timer" aria-label="Time until the wedding">{[Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].map((n,i)=><div key={i}><strong>{String(n).padStart(2,'0')}</strong><span>{['Days','Hours','Minutes','Seconds'][i]}</span></div>)}</div>;
}
function https(value:string){try{const url=new URL(value);return url.protocol==='https:'?url.href:null}catch{return null}}

export default function Storybook({data,design}:{data:InvitationRenderData;design:StoryDesign}){
 const config=settings[design],muslim=!['heirloom','swan'].includes(design);
 const [theme,setTheme]=useState(data.themeColor||config.theme),[entered,setEntered]=useState(Boolean(data.embedded)),[opening,setOpening]=useState(false),[notice,setNotice]=useState('');
 const base=palettes[theme as keyof typeof palettes]??palettes[config.theme as keyof typeof palettes];
 const signatures={heirloom:{ink:'#665235',gold:'#aa8b55',paper:'#fcf9f1',soft:'#eee7d9'},swan:{ink:'#293238',gold:'#969d9b',paper:'#fcfcfa',soft:'#e9ebe7'},pearl:{ink:'#4e3c41',gold:'#aa8a75',paper:'#fbf8f4',soft:'#eee3db'},andalus:{ink:'#29292b',gold:'#985148',paper:'#fbf8f0',soft:'#ede4d8'},qamar:{ink:'#f2eee6',gold:'#b9aa90',paper:'#17191d',soft:'#24262b'}};
 const palette=theme===config.theme?signatures[design]:design==='qamar'?{ink:base.paper,gold:base.gold,paper:base.ink,soft:base.ink}:base;
 const root=useRef<HTMLDivElement>(null),gate=useRef<HTMLDialogElement>(null),replay=useRef<HTMLButtonElement>(null);
 const sections=data.sections??[],events=sections.filter(s=>eventTypes.includes(s.type));
 const jumpToEvents=(event:MouseEvent<HTMLAnchorElement>)=>{event.preventDefault();const target=root.current?.querySelector<HTMLElement>('#sb-events');if(target){history.replaceState(history.state,'','#sb-events');requestAnimationFrame(()=>target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}))}};
 const finish=()=>{gate.current?.close();setEntered(true);replay.current?.focus({preventScroll:true})};
 useEffect(()=>{if(entered)return;gate.current?.showModal();gate.current?.querySelector<HTMLElement>('h2')?.focus({preventScroll:true});const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=old}},[entered]);
 useEffect(()=>{if(!opening||entered)return;const timer=setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?50:1800);return()=>clearTimeout(timer)},[opening,entered]);
 useEffect(()=>{
  if(data.embedded)return;
  const hidden:HTMLElement[]=[];
  document.querySelectorAll<HTMLElement>('[data-section-type],[data-native-parents]').forEach(el=>{if(!el.hidden){el.hidden=true;hidden.push(el)}});
  const moved:Array<()=>void>=[];
  for(const [selector,anchorSelector,klass] of [['#native-rsvp','.sb-rsvp-anchor','sb-native-rsvp'],['.invitation-page > .invitation-card video','.sb-film-anchor','sb-native-film']]){
   const found=document.querySelector<HTMLElement>(selector),native=selector.includes('video')?found?.closest<HTMLElement>('.invitation-card'):found;
   if(!native)continue;const parent=native.parentNode,next=native.nextSibling,wasHidden=native.hidden,anchor=root.current?.querySelector(anchorSelector);
   if(anchor){native.hidden=false;anchor.append(native);native.classList.add(klass)}else native.hidden=true;
   moved.push(()=>{native.hidden=wasHidden;native.classList.remove(klass);parent?.insertBefore(native,next&&next.parentNode===parent?next:null)});
  }
  return()=>{moved.reverse().forEach(undo=>undo());hidden.forEach(el=>el.hidden=false)};
 },[data]);
 const share=async()=>{try{if(navigator.share)await navigator.share({title:`${data.groom} & ${data.bride}`,url:location.href});else{await navigator.clipboard.writeText(location.href);setNotice('Invitation link copied.')}}catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setNotice('Copy the invitation link from your address bar.')}};
 const locations=new Map<string,string[]>();events.forEach(s=>{const place=[s.payload.venue,s.payload.address].filter(Boolean).join(', ');if(place){const names=locations.get(place)??[];if(s.show_name!==false)names.push(text(s.payload,'title',s.label));locations.set(place,names)}});
 if(!locations.size&&data.venue)locations.set([data.venue,data.address].filter(Boolean).join(', '),['Wedding venue']);
 const style={'--sb-ink':palette.ink,'--sb-gold':palette.gold,'--sb-paper':palette.paper,'--sb-soft':palette.soft} as CSSProperties;
 return <div ref={root} className={`storybook-v1 sb-${design}${entered?' sb-entered':''}`} style={style}>
  {(data.demo||data.preview)&&<aside className="sb-palette" aria-label="Preview color theme"><span>Invitation shades</span><div>{Object.entries(palettes).map(([name,p])=><button key={name} type="button" aria-label={`${name===config.theme?'signature':name} color theme`} aria-pressed={theme===name} title={name} style={{background:name===config.theme?(design==='qamar'?signatures[design].paper:signatures[design].ink):p.ink}} onClick={()=>setTheme(name)}/>)}</div><small>{data.preview?'Save your selection in Edit invitation → Invitation color theme.':'Explore a shade for your celebration.'}</small></aside>}
  <dialog ref={gate} className={`sb-gate${opening?' sb-opening':''}`} onCancel={e=>{e.preventDefault();finish()}} aria-labelledby="sb-gate-title">
   <div className="sb-gate-paper"><div className="sb-gate-text"><span className="sb-kicker">A wedding invitation</span><h2 id="sb-gate-title" tabIndex={-1}>{config.entry}</h2><p>{data.groom} <i>&amp;</i> {data.bride}</p></div>
    <button className="sb-open" aria-label="Open invitation" disabled={opening} onClick={()=>setOpening(true)}>{design==='heirloom'?<KeyArt/>:design==='swan'?<Feather/>:<Rosette/>}<span>{opening?'Your invitation is unfolding…':config.hint}</span></button>
    <div className="sb-gate-ripples" aria-hidden="true"><span/><span/><span/></div><button className="sb-skip" onClick={finish}>Skip introduction</button>
   </div>
  </dialog>
  <nav className="sb-nav" aria-label="Invitation navigation"><span>{data.groom[0]} <i>&amp;</i> {data.bride[0]}</span><div>{events.length>0&&<a href="#sb-events" onClick={jumpToEvents}>Our celebrations</a>}<button ref={replay} onClick={()=>{setOpening(false);setEntered(false)}}><MailOpen size={15}/> Open again</button></div></nav>
  <main>
   {sections.map(section=>{const p=section.payload;
    if(section.type==='hero')return <section className="sb-hero" key={section.id} aria-label="Wedding invitation">{design==='swan'?<img className="sb-swan-painting" src="/images/templates/storybook-shared-v1/swan-lake-v2.webp" alt="Two white swans resting together on a still silver lake" fetchPriority="high"/>:<Scene design={design}/>}<div className="sb-hero-copy"><span className="sb-kicker">{text(p,'intro',muslim?'The Nikah celebration of':'The wedding of')}</span><h1><span>{data.groom}</span><i>&amp;</i><span>{data.bride}</span></h1><p>{data.weddingDate}</p>{p.invocation&&<p className="sb-invocation">{text(p,'invocation')}</p>}{events.length>0&&<a href="#sb-events" className="sb-scroll" onClick={jumpToEvents}>Our celebrations <ChevronDown size={15}/></a>}</div><span className="sb-hero-line">{config.line}</span></section>;
    if(eventTypes.includes(section.type)){
     const events=eventRun(sections,section.id,data.authoringVersion===2);if(!events.length)return null;
     return <Celebrations key={section.id} data={data} design={design} events={events}/>;
    }
    if(section.type==='countdown')return <section key={section.id} className="sb-section sb-countdown"><span className="sb-kicker">Every moment brings us closer</span><h2>Until our forever begins</h2><Countdown date={data.countdownAt}/></section>;
    if(section.type==='couple_story')return <section key={section.id} className="sb-section sb-story"><div className="sb-portrait">{data.couplePhoto?<img src={data.couplePhoto} alt={`${data.groom} and ${data.bride}`} loading="lazy"/>:<FacelessCouple muslim={muslim}/>}</div><div><span className="sb-kicker">A chapter, written together</span><SectionHeading section={section}/><p>{text(p,'content')}</p></div></section>;
    if(section.type==='blessings'){const groom=text(p,'groom_family',data.groomParents),bride=text(p,'bride_family',data.brideParents);return (groom||bride)?<section className="sb-section sb-blessings" key={section.id}><Rosette className="sb-rosette"/><SectionHeading section={section}/><div>{groom&&<p><small>The groom’s family</small>{groom}</p>}{bride&&<p><small>The bride’s family</small>{bride}</p>}</div></section>:null}
    if(section.type==='venue')return data.features?.google_maps&&locations.size?<section key={section.id} className="sb-section sb-locations"><SectionHeading section={section}/><div>{Array.from(locations).map(([place,names])=><article key={place}>{!!names.length&&<h3>{names.join(' & ')}</h3>}<p>{place}</p><ExternalFrame title={`${names.join(' & ')||'Venue'} map`} src={'https://maps.google.com/maps?q='+encodeURIComponent(place)+'&z=15&output=embed'} loading="lazy" referrerPolicy="no-referrer" allowFullScreen/><a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place)} target="_blank" rel="noopener noreferrer">Open directions</a></article>)}</div></section>:null;
    if(section.type==='rsvp_block')return data.demo?<section key={section.id} className="sb-section sb-reply"><Rosette className="sb-rosette"/><h2>A place, saved for you.</h2><p>Imagine your guests opening this invitation.</p><a className="sb-button" href={data.inquiryUrl}>Make this invitation yours</a></section>:<section key={section.id} className="sb-section sb-reply sb-rsvp-anchor"><h2>Will you join us?</h2></section>;
    if(section.type==='wedding_film')return <section key={section.id} className="sb-section sb-film-anchor"/>;
    if(section.type==='livestream'){const url=https(text(p,'url'));return url?<section key={section.id} className="sb-section"><SectionHeading section={section}/><p>{text(p,'note')}</p><a className="sb-button" href={url} target="_blank" rel="noopener noreferrer"><Play size={15}/> Watch the ceremony</a></section>:null}
    if(section.type==='closing')return <footer key={section.id} className="sb-section sb-closing"><Rosette className="sb-rosette"/><p className="sb-signature">{data.groom} <i>&amp;</i> {data.bride}</p><p>{text(p,'message')}</p><button className="sb-button" onClick={share}><Share2 size={15}/> Share our invitation</button><span role="status">{notice}</span></footer>;
    return <section key={section.id} className={`sb-section sb-copy${['bismillah','dua_1','dua_2'].includes(section.type)?' sb-prayer':''}`}><Rosette className="sb-rosette"/><SectionHeading section={section}/>{p.arabic&&<p className="sb-arabic" lang="ar" dir="rtl">{text(p,'arabic')}</p>}{['meaning','message','content','verse','reference'].map(k=>p[k]&&<p key={k}>{text(p,k)}</p>)}{Array.isArray(p.names)&&<ul>{p.names.map((name,i)=><li key={i}>{name}</li>)}</ul>}</section>;
   })}
  </main>
  {data.musicUrl&&data.features?.music&&<MusicButton src={data.musicUrl}/>}
 </div>;
}
