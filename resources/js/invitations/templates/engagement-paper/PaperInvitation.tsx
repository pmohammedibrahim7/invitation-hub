import type {ReactNode} from 'react';
import {useState,useEffect,useLayoutEffect,useRef} from 'react';
import {Heart,Gem,Flower2,Mail,Navigation,MapPin,Gift,Glasses,Clock,CalendarDays} from 'lucide-react';
import type {InvitationRenderData} from '../renderer';
import VenueMap from './VenueMap';
import {directions,eventRun,eventTypes} from '../eventData';
import {LegacyStream} from '../LegacyContent';
import {SectionHeading,sectionTitle} from '../../SectionHeading';
import {useInvitationMotion} from '../../useInvitationMotion';
import {MusicButton} from '../../MusicButton';
import '@fontsource/great-vibes/latin-400.css';
import './paper.css';

const seals={blush:Heart,sage:Flower2,porcelain:Gem};
type Section=NonNullable<InvitationRenderData['sections']>[number];

function EventRow({section,index,links}:{section:Section;index:number;links:boolean}){
    const p=section.payload, Icon=[Glasses,Gem,Gift][index%3];
    const place=[p.venue,p.address].filter(Boolean).join(', ');
    const date=String(p.date||''),time=String(p.time||'');
    const dateLabel=date?new Date(date+'T12:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'';
    const timeLabel=time?new Date('2000-01-01T'+time+'Z').toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',timeZone:'UTC'}):'';
    return <article className="pi-event"><span className="pi-event-icon"><Icon/></span><div>
        {sectionTitle(section)&&<h3>{sectionTitle(section)}</h3>}
        <div className="pi-pills">{date&&<time dateTime={date}><CalendarDays/>{dateLabel}</time>}{time&&<time dateTime={time}><Clock/>{timeLabel}</time>}</div>
        {(place||p.map_url)&&<p><MapPin/>{links?<a href={directions(p,place)} target="_blank" rel="noreferrer">{place||'Get directions'}</a>:place}</p>}
    </div>{links&&<VenueMap payload={p} place={place} title={String(p.venue||section.label||'Event')+' location'}/>}</article>;
}

type PaperProps = {data:InvitationRenderData; anniversary?:boolean; wedding?:boolean; artwork?:string; renderCountdown?:(section:Section)=>ReactNode} & (
    {palette:keyof typeof seals; cover?:undefined} |
    {palette:'amber'|'orchid'|'tide'|'cherry'|'ginkgo'|'silver'|'album'|'locket'|'capsule'|'record'|'rail'|'vellum'|'lantern'|'conservatory'; cover:{envelope:ReactNode; scene?:ReactNode; seal:typeof Heart; action:string; duration:number}}
);
export default function PaperInvitation({palette,data,cover,anniversary=false,wedding=false,artwork,renderCountdown}:PaperProps){
    const [phase,setPhase]=useState<'sealed'|'opening'|'open'>('sealed');
    const body=useRef<HTMLDivElement>(null),heading=useRef<HTMLHeadingElement>(null);
    useInvitationMotion(body,phase==='open',data);
    useEffect(()=>{
        if(phase!=='opening')return;
        const id=setTimeout(()=>setPhase('open'),cover?.duration??1100);return ()=>clearTimeout(id);
    },[phase,cover?.duration]);
    useLayoutEffect(()=>{
        if(phase==='open'){heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'nearest',behavior:'instant'})}
    },[phase]);
    const Seal=cover?cover.seal:seals[palette],sections=data.sections??[],hero=sections.find(s=>s.type==='hero');
    const art=artwork??((anniversary?'/images/anniversary/':'/images/engagement-paper/')+palette+'.webp');
    const names=<>{data.bride}<em>&amp;</em>{data.groom}</>;
    const place=[data.venue,data.address].filter(Boolean).join(', ');
    return <div className={'pi pi-'+palette+(wedding?' pi-wedding':'')} data-phase={phase} data-embedded={data.embedded||undefined}>
        <div className="pi-petals" aria-hidden="true">{[4,11,89,96].map((x,i)=><i key={x} style={{left:x+'%',animationDelay:-i*4+'s'}}/>)}</div>
        {phase!=='open'?<div className="pi-cover"><img className="pi-art" src={art} alt=""/>
            {cover?.scene}
            <p className="pi-label">{wedding?'Wedding invitation':anniversary?'Wedding anniversary invitation':'Engagement invitation'}</p><h1>{data.bride} <i>&amp;</i> {data.groom}</h1>
            <button type="button" className="pi-open" disabled={phase==='opening'} onClick={()=>setPhase(matchMedia('(prefers-reduced-motion: reduce)').matches?'open':'opening')}>
                {cover?cover.envelope:<span className="pi-envelope" aria-hidden="true"><b className="pi-sheet">{data.bride[0]} · {data.groom[0]}</b><i className="pi-fold"/><i className="pi-flap"/><i className="pi-seal"><Seal/></i></span>}
                <span className="pi-label">{cover?.action??'Open invitation'}</span>
            </button>{anniversary && hero?.payload.intro && <p className="an-milestone">{hero.payload.intro}</p>}<p className="pi-dateline">{data.weddingDate}</p>
        </div>:<>
            <div className="pi-hero"><img className={'pi-art'+(data.couplePhoto&&data.couplePhoto!==art?' pi-portrait':'')} src={data.couplePhoto||art} alt=""/>
                <Seal className="pi-emblem"/>{hero?.payload.intro&&<p className="pi-label">{hero.payload.intro}</p>}
                <h1 ref={heading} tabIndex={-1}>{names}</h1><div className="pi-rule"><Heart/></div><p className="pi-dateline">{data.weddingDate}</p>{data.venue&&<p>{data.venue}</p>}
            </div>
            <div ref={body} className="legacy-content pi-body">{sections.map(s=>{
                const p=s.payload;
                if(s===hero)return null;
                if(wedding && s.type==='rsvp_block' && !data.rsvp?.call && !data.rsvp?.whatsapp && !data.rsvp?.form)return null;
                if(eventTypes.includes(s.type)){
                    const group=eventRun(sections,s.id);return group.length?<section className="pi-band" key={s.id}><small>Join us for</small><h2>Celebrations &amp; events</h2><div className="pi-agenda">{group.map((item,i)=><EventRow key={item.id} section={item} index={i} links={!!data.features?.google_maps}/>)}</div></section>:null;
                }
                if(s.type==='countdown')return <section className="pi-band pi-count" key={s.id}><small>Counting down to</small>{renderCountdown ? renderCountdown(s) : <LegacyStream data={{...data,sections:[s]}}/>}</section>;
                if(s.type==='blessings')return <section className="pi-band" key={s.id}><small>Together with</small><SectionHeading section={s}/><div className="pi-families">{[['Groom’s family',p.groom_family||data.groomParents||data.groom],['Bride’s family',p.bride_family||data.brideParents||data.bride]].map(([label,value])=><article key={String(label)}><small>{label}</small><p>{value}</p></article>)}</div></section>;
                if(s.type==='venue')return place||data.mapUrl?<section className="pi-band" key={s.id}><small>Celebrate with us at</small><h2>The venue</h2><div className="pi-venue">{data.features?.google_maps&&<VenueMap payload={{map_url:data.mapUrl}} place={place} title={(data.venue||'Venue')+' location'}/>}<div className="pi-location">{data.features?.google_maps&&<a href={directions({map_url:data.mapUrl},place)} target="_blank" rel="noreferrer"><Navigation size={15}/> Get directions</a>}</div><h3>{data.venue}</h3><p>{data.address}</p></div></section>:null;
                if(s.type==='invitation_message')return <section className="pi-band pi-note" key={s.id}><Mail/><h2>{anniversary?'A note from us':'A note from our families'}</h2><p>{p.message}</p></section>;
                return <LegacyStream key={s.id} data={{...data,sections:[s]}}/>;
            })}<footer><strong>{data.bride} &amp; {data.groom}</strong><div className="pi-rule"><Heart/></div><span className="pi-label">{data.weddingDate}</span></footer></div>
            {data.musicUrl&&data.features?.music&&<MusicButton src={data.musicUrl}/>}
        </>}
    </div>;
}
