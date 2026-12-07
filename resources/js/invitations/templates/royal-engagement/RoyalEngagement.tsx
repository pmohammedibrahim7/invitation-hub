import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Flower2, Orbit, Sprout, Sun, Sparkles} from 'lucide-react';
import type {InvitationRenderData} from '../renderer';
import {LegacyStream} from '../LegacyContent';
import {eventRun,eventTypes} from '../eventData';
import {SectionHeading} from '../../SectionHeading';
import {MusicButton} from '../../MusicButton';
import {useInvitationMotion} from '../../useInvitationMotion';
import './royal.css';

const houses={
    astral:{Icon:Orbit,action:'Turn the celestial seal',art:'/images/templates/edition-shared-v1/qamar.webp'},
    silk:{Icon:Flower2,action:'Untie the silk ribbon',art:'/images/templates/atelier-shared-v1/romantic.webp'},
    jali:{Icon:Sun,action:'Open the filigree gates',art:'/images/templates/edition-shared-v1/andalus.webp'},
};
type Design=keyof typeof houses;

function Envelope({design,initials}:{design:Design;initials:string}){
    const {Icon}=houses[design];
    return <span className="re-envelope" aria-hidden="true">
        <span className="re-paper"><Icon/>{initials}</span>
        {design==='astral' ? <><span className="re-pocket"/><span className="re-flap"/><span className="re-astrolabe"><Orbit/></span></>
        :design==='silk'?<><span className="re-folio"><Sprout/><Flower2/><Sprout/></span><span className="re-ribbon"/><span className="re-bow"><i/><i/></span></>
        :<><span className="re-door left"/><span className="re-door right"/><span className="re-clasp"><Sun/></span></>}
    </span>;
}

function Petals(){
    return <div aria-hidden="true" className="re-drift">{[3,10,17,86,93,97].map((x,i)=><i key={x} style={{left:x+'%',animationDelay:(-3*i)+'s',animationDuration:(16+i*1.7)+'s'}}><Flower2 size={10+i%3*2}/></i>)}</div>;
}

export default function RoyalEngagement({design,data}:{design:Design;data:InvitationRenderData}){
    const {Icon,action,art}=houses[design];
    const [phase,setPhase]=useState<'sealed'|'opening'|'open'>('sealed');
    const body=useRef<HTMLDivElement>(null),heading=useRef<HTMLHeadingElement>(null);
    useInvitationMotion(body,phase==='open',data);
    useEffect(()=>{
        if(phase!=='opening')return;
        const timer=setTimeout(()=>setPhase('open'),1460);
        return ()=>clearTimeout(timer);
    },[phase]);
    useLayoutEffect(()=>{
        if(phase==='open'&&heading.current){
            heading.current.focus({preventScroll:true});
            heading.current.scrollIntoView({block:'nearest',behavior:'instant'});
        }
    },[phase]);
    const sections=data.sections??[];
    const hero=sections.find(s=>s.type==='hero');
    const names=<>{data.bride} <em>&amp;</em> {data.groom}</>;
    const initials=[data.bride.trim()[0],data.groom.trim()[0]].join(' · ');
    const family=(side:'bride'|'groom',value:unknown)=><div><small>{side==='bride'?'Bride’s family':'Groom’s family'}</small><p>{String(value||data[side+'Parents' as 'brideParents'|'groomParents']||data[side])}</p></div>;
    return <div className={'re re-'+design} data-phase={phase}>
        <Petals/>
        {phase!=='open'?<div className="re-cover">
            <img src={art} className="re-backdrop" alt=""/>
            <div className="re-frame" aria-hidden="true">{[0,1,2,3].map(n=><i key={n}><Sprout/></i>)}</div>
            <div className="re-address"><Icon className="re-crest"/><p className="re-kicker">Engagement invitation</p><h1>{names}</h1><p className="re-date">{data.weddingDate}</p></div>
            <button type="button" className="re-open" disabled={phase==='opening'} onClick={()=>setPhase(matchMedia('(prefers-reduced-motion: reduce)').matches?'open':'opening')}>
                <Envelope design={design} initials={initials}/><span className="re-action">{action}</span>
            </button>
        </div>:<>
            <div className="re-hero">
                <img className="re-hero-art" src={art} alt=""/>
                <div className="re-title"><Icon className="re-crest"/>
                {hero?.payload.invocation&&<p>{hero.payload.invocation}</p>}
                <p className="re-kicker">{hero?.payload.intro}</p>
                <h1 ref={heading} tabIndex={-1}>{names}</h1><p className="re-date">{data.weddingDate}</p>{data.venue&&<p>{data.venue}</p>}</div>
            </div>
            <div className="legacy-content re-programme" ref={body}>
                {sections.map(s=>{
                    if(s===hero)return null;
                    if(eventTypes.includes(s.type)){
                        const events=eventRun(sections,s.id);
                        return events.length?<section className="re-events" key={s.id}><h2>Celebrations</h2><LegacyStream data={{...data,sections:events}}/></section>:null;
                    }
                    if(s.type==='blessings')return <section className="re-families" key={s.id}><Sprout aria-hidden="true"/><SectionHeading section={s}/><div className="re-columns">{family('bride',s.payload.bride_family)}{family('groom',s.payload.groom_family)}</div></section>;
                    if(s.type==='invitation_message')return <section className="re-call" key={s.id}><Sparkles aria-hidden="true"/><h2>A note from our families</h2><p>{s.payload.message}</p><span>{names}</span></section>;
                    return <LegacyStream key={s.id} data={{...data,sections:[s]}}/>;
                })}
                {data.musicUrl&&data.features?.music&&<MusicButton src={data.musicUrl}/>}
            </div>
        </>}
    </div>;
}
