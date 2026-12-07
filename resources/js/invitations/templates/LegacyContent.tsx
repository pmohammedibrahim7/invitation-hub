import ExternalFrame from '../../privacy/ExternalFrame';
import {useLayoutEffect,useState,useEffect,useRef,type RefObject} from 'react';
import {createPortal} from 'react-dom';
import type {InvitationRenderData} from './renderer';
import {SectionHeading} from '../SectionHeading';
import {directions,eventTypes,mapEmbed} from './eventData';
import './legacy-content.css';

type Section=NonNullable<InvitationRenderData['sections']>[number];
export const legacyLayouts:Record<string,{anchor:string;hide:string;skin:string}>={
 'engagement-rings-v1':{anchor:'.evening',hide:'.fam,.evening,.count',skin:'classic'},
 'fouzan-v1':{anchor:'#fv-events',hide:'#fv-events',skin:'blush'},
 'fouzan-jasmine-v1':{anchor:'.jv-footer',hide:'.jv-families,.jv-countdown,.jv-events,.jv-extra',skin:'jasmine'},
 'burgundy-velvet-v1':{anchor:'.av-footer',hide:'.av-families,.av-countdown,.av-events,.av-extra',skin:'velvet'},
 'pearl-garden-v1':{anchor:'.av-footer',hide:'.av-families,.av-countdown,.av-events,.av-extra',skin:'pearl'},
 'emerald-courtyard-v1':{anchor:'.av-footer',hide:'.av-families,.av-countdown,.av-events,.av-extra',skin:'emerald'},
 'midnight-moon-v1':{anchor:'.av-footer',hide:'.av-families,.av-countdown,.av-events,.av-extra',skin:'midnight'},
 'fs-garden-v1':{anchor:'#events',hide:'#bismillah,#countdown,#events,#location',skin:'garden'},
 'sujjad-v1':{anchor:'#date',hide:'#quote,#date,#compliments',skin:'classic'},
 'nabeel-v1':{anchor:'#wedding-date',hide:'#duaSection,#wedding-date,#footerTemp',skin:'night'},
 'tashiq-v1':{anchor:'#wedding-date',hide:'#wedding-date,[data-section-feature]',skin:'night'},
 'nikah-storybook-v1':{anchor:'.flower-box',hide:'.woodland,.flower-box,.kin,.our-story,.dua-block,.palace',skin:'storybook'},
};

function Countdown({date}:{date?:string}){
 const [now,setNow]=useState(Date.now());useEffect(()=>{const id=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(id)},[]);
 const remaining=Math.max(0,Math.floor((new Date(date??'').getTime()-now)/1000));
 if(!Number.isFinite(remaining))return null;
 return <div className="lc-clock">{[Math.floor(remaining/86400),Math.floor(remaining/3600)%24,Math.floor(remaining/60)%60,remaining%60].map((n,i)=><span key={i}><strong>{n}</strong><small>{['Days','Hours','Minutes','Seconds'][i]}</small></span>)}</div>;
}

function Event({section,data,index}:{section:Section;data:InvitationRenderData;index:number}){
 const p=section.payload,place=[p.venue,p.address].filter(Boolean).join(', '),date=String(p.date??'');
 return <article className="lc-event"><span className="lc-number">{String(index+1).padStart(2,'0')}</span><SectionHeading section={section}/><time dateTime={date}>{date}</time>{p.time&&<p className="lc-time">{String(p.time)} <small>{data.timezone}</small></p>}{p.venue&&<h3>{String(p.venue)}</h3>}{p.address&&<p>{String(p.address)}</p>}{data.features?.google_maps&&(place||p.map_url)&&<><a href={directions(p,place)} target="_blank" rel="noopener noreferrer">Get directions ↗</a>{place&&<ExternalFrame title={`${section.label||'Event'} location`} src={mapEmbed(p,place)} loading="lazy" referrerPolicy="no-referrer" allowFullScreen/>}</>}</article>;
}

function NativeSlot({selector,video=false,embedded}:{selector:string;video?:boolean;embedded?:boolean}){
 const slot=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  if(embedded||!slot.current)return;
  const found=document.querySelector<HTMLElement>(selector),node=video?found?.closest<HTMLElement>('.invitation-card'):found;
  if(!node||!node.parentNode)return;
  const parent=node.parentNode,next=node.nextSibling,hidden=node.hidden;
  slot.current.append(node);node.hidden=false;
  return()=>{node.hidden=hidden;parent.insertBefore(node,next?.parentNode===parent?next:null)};
 },[selector,video,embedded]);
 return <div ref={slot}/>;
}

// Legacy designs retain their original envelope, hero, typography and music.
// The opt-in authoring stream replaces their fixed event slots inside that design.
export default function LegacyContent({root,rendererKey,data}:{root:RefObject<HTMLDivElement|null>;rendererKey:string;data:InvitationRenderData}){
 const [target,setTarget]=useState<HTMLElement|null>(null),layout=legacyLayouts[rendererKey];
 useLayoutEffect(()=>{
  if(!layout||!root.current)return;
  const host=root.current,anchor=host.querySelector<HTMLElement>(layout.anchor)??host.querySelector<HTMLElement>('footer');
  if(!anchor)return;
  const mount=document.createElement('div');mount.className=`legacy-content lc-${layout.skin}`;anchor.before(mount);
  const hidden:HTMLElement[]=[];
  const hide=(el:HTMLElement)=>{if(!el.hidden){el.hidden=true;hidden.push(el)}};
  host.querySelectorAll<HTMLElement>(layout.hide).forEach(hide);
  if(!data.embedded)document.querySelectorAll<HTMLElement>('[data-section-type]').forEach(hide);
  setTarget(mount);
  return()=>{mount.remove();hidden.forEach(el=>el.hidden=false)};
 },[root,layout,data]);
 if(!target)return null;
 return createPortal(<LegacyStream data={data}/>,target);
}

export function LegacyStream({data}:{data:InvitationRenderData}){
 const sections=data.sections??[];let number=0;
 return <>{sections.map((section,i)=>{
  if(eventTypes.includes(section.type)){
   if(i>0&&eventTypes.includes(sections[i-1].type))return null;
   const events:Section[]=[];for(let n=i;n<sections.length&&eventTypes.includes(sections[n].type);n++)events.push(sections[n]);
   return <section key={section.id} className="lc-events"><div className="lc-event-grid">{events.map(s=><Event key={s.id} section={s} data={data} index={number++}/>)}</div></section>;
  }
  const p=section.payload;
  if(section.type==='rsvp_block')return <section key={section.id} className="lc-block"><SectionHeading section={section}/><NativeSlot selector="#native-rsvp" embedded={data.embedded}/></section>;
  if(section.type==='wedding_film')return <section key={section.id} className="lc-block"><SectionHeading section={section}/><NativeSlot selector=".invitation-page > .invitation-card video" video embedded={data.embedded}/></section>;
  if(section.type==='venue'){
   const place=[data.venue,data.address].filter(Boolean).join(', ');
   return data.features?.google_maps&&place?<section key={section.id} className="lc-block"><SectionHeading section={section}/><p>{place}</p><a href={directions({map_url:data.mapUrl},place)} target="_blank" rel="noopener noreferrer">Get directions ↗</a><ExternalFrame title="Wedding venue" src={mapEmbed({map_url:data.mapUrl},place)} loading="lazy" referrerPolicy="no-referrer"/></section>:null;
  }
  if(section.type==='hero'&&!p.invocation&&!p.intro)return null;
  return <section className={`lc-block lc-${section.type}`} key={section.id}>
   {section.type!=='hero'&&<SectionHeading section={section}/>}
   {section.type==='countdown'?<Countdown date={data.countdownAt}/>:<>
    {p.arabic&&<p className="lc-arabic" lang="ar" dir="rtl">{String(p.arabic)}</p>}
    {['invocation','intro','meaning','message','content','verse','reference','bride_family','groom_family','note'].map(key=>p[key]&&<p key={key}>{String(p[key])}</p>)}
    {Array.isArray(p.names)&&<ul>{p.names.map((name,n)=><li key={n}>{name}</li>)}</ul>}
    {section.type==='livestream'&&typeof p.url==='string'&&<a href={p.url} target="_blank" rel="noopener noreferrer">Watch the ceremony ↗</a>}
   </>}
  </section>;
 })}</>;
}
