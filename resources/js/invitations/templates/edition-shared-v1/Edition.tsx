import ExternalFrame from '../../../privacy/ExternalFrame';
import {eventRun} from '../eventData';
import {useEffect,useRef,useState,type CSSProperties,type MouseEvent} from 'react';
import {MailOpen,Share2,Play,ChevronDown} from 'lucide-react';
import type {InvitationRenderData} from '../renderer';
import {SectionHeading} from '../../SectionHeading';
import {MusicButton} from '../../MusicButton';
import {KeyRound,Gem,Flower2,MoonStar,Feather} from 'lucide-react';
import type {StoryDesign} from '../storybook-shared-v1/Artwork';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource/amiri/arabic-400.css';
import './style.css';
import './responsive.css';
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
 return <div className="ed-clock" role="timer" aria-label="Time until the wedding">{[Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60].map((n,i)=><div key={i}><strong>{String(n).padStart(2,'0')}</strong><span>{['Days','Hours','Minutes','Seconds'][i]}</span></div>)}</div>;
}
function https(value:string){try{const url=new URL(value);return url.protocol==='https:'?url.href:null}catch{return null}}

export default function Edition({data,design}:{data:InvitationRenderData;design:StoryDesign}){
 const config=settings[design],muslim=!['heirloom','swan'].includes(design);
 const [theme,setTheme]=useState(data.themeColor||config.theme),[entered,setEntered]=useState(Boolean(data.embedded)),[opening,setOpening]=useState(false),[notice,setNotice]=useState('');
 const base=palettes[theme as keyof typeof palettes]??palettes[config.theme as keyof typeof palettes];
 const signatures={heirloom:{ink:'#342b22',gold:'#a47b40',paper:'#fbf5e8',soft:'#e8dfcd'},swan:{ink:'#283033',gold:'#9d9e91',paper:'#fffefb',soft:'#e9ebe5'},pearl:{ink:'#3f3d39',gold:'#ab8b68',paper:'#fcf8f2',soft:'#e9dfd2'},andalus:{ink:'#254c4c',gold:'#af704f',paper:'#fbf5eb',soft:'#d9e5dd'},qamar:{ink:'#f8efe3',gold:'#c28b64',paper:'#1a1d23',soft:'#272b33'}};
 const palette=theme===config.theme?signatures[design]:design==='qamar'?{ink:base.paper,gold:base.gold,paper:base.ink,soft:base.ink}:base;
 const root=useRef<HTMLDivElement>(null),gate=useRef<HTMLDialogElement>(null),replay=useRef<HTMLButtonElement>(null);
 const sections=data.sections??[],events=sections.filter(s=>eventTypes.includes(s.type));
 const jumpToEvents=(event:MouseEvent<HTMLAnchorElement>)=>{event.preventDefault();const target=root.current?.querySelector<HTMLElement>('#ed-events');if(target){history.replaceState(history.state,'','#ed-events');requestAnimationFrame(()=>target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}))}};
 const finish=()=>{gate.current?.close();setEntered(true);replay.current?.focus({preventScroll:true})};
 useEffect(()=>{if(entered)return;gate.current?.showModal();gate.current?.querySelector<HTMLElement>('h2')?.focus({preventScroll:true});const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.body.style.overflow=old}},[entered]);
 useEffect(()=>{if(!opening||entered)return;const timer=setTimeout(finish,matchMedia('(prefers-reduced-motion: reduce)').matches?50:1800);return()=>clearTimeout(timer)},[opening,entered]);
 useEffect(()=>{
  if(data.embedded)return;
  const hidden:HTMLElement[]=[];
  document.querySelectorAll<HTMLElement>('[data-section-type],[data-native-parents],.invitation-card:has(> .invitation-images)').forEach(el=>{if(!el.hidden){el.hidden=true;hidden.push(el)}});
  const moved:Array<()=>void>=[];
  for(const [selector,anchorSelector,klass] of [['#native-rsvp','.ed-rsvp-anchor','ed-native-rsvp'],['.invitation-page > .invitation-card video','.ed-film-anchor','ed-native-film']]){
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
 const scene=design==='swan'?'/images/templates/storybook-shared-v1/swan-lake-v2.webp':`/images/templates/edition-shared-v1/${design}.webp`;
 const Seal={heirloom:KeyRound,swan:Feather,pearl:Gem,andalus:Flower2,qamar:MoonStar}[design];
 const style={'--ed-ink':palette.ink,'--ed-gold':palette.gold,'--ed-paper':palette.paper,'--ed-soft':palette.soft} as CSSProperties;
 return <div ref={root} data-design={design} className={`edition-v1 ed-${design}${entered?' ed-entered':''}`} style={style}>
  {(data.demo||data.preview)&&<aside className="ed-palette" aria-label="Preview color theme"><span>Invitation shades</span><div>{Object.entries(palettes).map(([name,p])=><button key={name} type="button" aria-label={`${name===config.theme?'signature':name} color theme`} aria-pressed={theme===name} title={name} style={{background:name===config.theme?(design==='qamar'?signatures[design].paper:signatures[design].ink):p.ink}} onClick={()=>setTheme(name)}/>)}</div><small>{data.preview?'Save your selection in Edit invitation → Invitation color theme.':'Explore a shade for your celebration.'}</small></aside>}
  <dialog ref={gate} className={`ed-gate${opening?' ed-opening':''}`} onCancel={e=>{e.preventDefault();finish()}} aria-labelledby="ed-gate-title">
   <div className="ed-gate-world"><img className="ed-gate-art" src={scene} alt="" fetchPriority="high"/><div className="ed-gate-shade"/><div className="ed-gate-copy"><span className="ed-kicker">A personal wedding invitation</span><h2 id="ed-gate-title" tabIndex={-1}>{data.groom}<i>&amp;</i>{data.bride}</h2><p>{data.weddingDate}</p><button className="ed-reveal" aria-label="Open invitation" disabled={opening} onClick={()=>setOpening(true)}><span className="ed-seal"><Seal strokeWidth={1}/></span><span>{opening?'Unfolding your celebration…':config.hint}</span></button></div><button className="ed-skip" onClick={finish}>Skip introduction</button></div>
  </dialog>
  <nav className="ed-nav" aria-label="Invitation navigation"><span>{data.groom[0]} <i>&amp;</i> {data.bride[0]}</span><div>{events.length>0&&<a href="#ed-events" onClick={jumpToEvents}>Our celebrations</a>}<button ref={replay} onClick={()=>{setOpening(false);setEntered(false)}}><MailOpen size={15}/> Open again</button></div></nav>
  <main>
   {sections.map(section=>{const p=section.payload;
    if(section.type==='hero')return <section className={`ed-hero ed-hero-${design}`} key={section.id} aria-label="Wedding invitation"><div className="ed-hero-visual"><img src={scene} alt={design==='swan'?'Two swans on a still pearl lake':`${config.name} sculptural wedding artwork`} fetchPriority="high"/></div><div className="ed-hero-shade"/><div className="ed-hero-copy"><span className="ed-kicker">{text(p,'intro',muslim?'The Nikah celebration of':'Together with our families')}</span><h1><span>{data.groom}</span><i>&amp;</i><span>{data.bride}</span></h1><div className="ed-hero-date"><span>Save our date</span><p>{data.weddingDate}</p></div>{p.invocation&&<p className="ed-invocation">{text(p,'invocation')}</p>}{events.length>0&&<a href="#ed-events" className="ed-scroll" onClick={jumpToEvents}>Explore the celebration <ChevronDown size={15}/></a>}</div><div className="ed-art-label" aria-hidden="true"><span/>{config.line}</div></section>;
    if(eventTypes.includes(section.type)){
     const events=eventRun(sections,section.id,data.authoringVersion===2);if(!events.length)return null;
     return <Celebrations key={section.id} data={data} design={design} events={events}/>;
    }
    if(section.type==='countdown')return <section key={section.id} className="ed-section ed-countdown"><span className="ed-kicker">Every moment brings us closer</span><h2>Until our forever begins</h2><Countdown date={data.countdownAt}/></section>;
    if(section.type==='couple_story')return <section key={section.id} className="ed-section ed-story" data-portrait="3d"><div className="ed-portrait">{data.couplePhoto?<img src={data.couplePhoto} alt={`${data.groom} and ${data.bride}`} loading="lazy"/>:<img className="ed-couple-model" src={`/images/templates/edition-shared-v1/couple-${muslim?'muslim':'christian'}.webp`} alt="3D-rendered bride and groom with completely blank faces, without eyes, nose or mouth" loading="lazy"/>}</div><div><span className="ed-kicker">A chapter, written together</span><SectionHeading section={section}/><p>{text(p,'content')}</p></div></section>;
    if(section.type==='blessings'){const groom=text(p,'groom_family',data.groomParents),bride=text(p,'bride_family',data.brideParents);return (groom||bride)?<section className="ed-section ed-blessings" key={section.id}><span className="ed-flourish" aria-hidden="true"/><SectionHeading section={section}/><div>{groom&&<p><small>The groom’s family</small>{groom}</p>}{bride&&<p><small>The bride’s family</small>{bride}</p>}</div></section>:null}
    if(section.type==='venue')return data.features?.google_maps&&locations.size?<section key={section.id} className="ed-section ed-locations"><SectionHeading section={section}/><div>{Array.from(locations).map(([place,names])=><article key={place}>{!!names.length&&<h3>{names.join(' & ')}</h3>}<p>{place}</p><ExternalFrame title={`${names.join(' & ')||'Venue'} map`} src={'https://maps.google.com/maps?q='+encodeURIComponent(place)+'&z=15&output=embed'} loading="lazy" referrerPolicy="no-referrer" allowFullScreen/><a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place)} target="_blank" rel="noopener noreferrer">Open directions</a></article>)}</div></section>:null;
    if(section.type==='rsvp_block')return data.demo?<section key={section.id} className="ed-section ed-reply"><span className="ed-flourish" aria-hidden="true"/><h2>A place, saved for you.</h2><p>Imagine your guests opening this invitation.</p><a className="ed-button" href={data.inquiryUrl}>Make this invitation yours</a></section>:<section key={section.id} className="ed-section ed-reply ed-rsvp-anchor"><h2>Will you join us?</h2></section>;
    if(section.type==='wedding_film')return <section key={section.id} className="ed-section ed-film-anchor"/>;
    if(section.type==='livestream'){const url=https(text(p,'url'));return url?<section key={section.id} className="ed-section"><SectionHeading section={section}/><p>{text(p,'note')}</p><a className="ed-button" href={url} target="_blank" rel="noopener noreferrer"><Play size={15}/> Watch the ceremony</a></section>:null}
    if(section.type==='closing')return <footer key={section.id} className="ed-section ed-closing"><span className="ed-flourish" aria-hidden="true"/><p className="ed-signature">{data.groom} <i>&amp;</i> {data.bride}</p><p>{text(p,'message')}</p><button className="ed-button" onClick={share}><Share2 size={15}/> Share our invitation</button><span role="status">{notice}</span></footer>;
    return <section key={section.id} className={`ed-section ed-copy${['bismillah','dua_1','dua_2'].includes(section.type)?' ed-prayer':''}`}><span className="ed-flourish" aria-hidden="true"/><SectionHeading section={section}/>{p.arabic&&<p className="ed-arabic" lang="ar" dir="rtl">{text(p,'arabic')}</p>}{['meaning','message','content','verse','reference'].map(k=>p[k]&&<p key={k}>{text(p,k)}</p>)}{Array.isArray(p.names)&&<ul>{p.names.map((name,i)=><li key={i}>{name}</li>)}</ul>}</section>;
   })}
  </main>
  {data.musicUrl&&data.features?.music&&<MusicButton src={data.musicUrl}/>}
 </div>;
}
