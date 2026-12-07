import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {Gem, Flower2, Crown} from 'lucide-react';
import {LegacyStream} from '../LegacyContent';
import {MusicButton} from '../../MusicButton';
import {useInvitationMotion} from '../../useInvitationMotion';
import type {InvitationRenderData} from '../renderer';
import './celebration.css';

const editions={
    portrait:{Mark:Gem, art:'/images/templates/edition-shared-v1/qamar.webp',action:'Break the gold seal'},
    garden:{Mark:Flower2, art:'/images/templates/atelier-shared-v1/garden.webp',action:'Unfold the floral invitation'},
    palace:{Mark:Crown, art:'/images/templates/atelier-shared-v1/regency.webp',action:'Open the palace gates'},
};

export default function Celebration({edition,data}:{edition:keyof typeof editions;data:InvitationRenderData}){
    const {Mark,art,action}=editions[edition];
    const [phase,setPhase]=useState<'sealed'|'opening'|'open'>('sealed');
    const open=phase==='open';
    const heading=useRef<HTMLHeadingElement>(null);
    const body=useRef<HTMLDivElement>(null);
    useInvitationMotion(body,open,data);
    function unseal(){
        if(phase==='sealed')setPhase(matchMedia('(prefers-reduced-motion: reduce)').matches?'open':'opening');
    }
    useEffect(()=>{
        if(phase!=='opening')return;
        const timer=window.setTimeout(()=>setPhase('open'),1320);
        return ()=>clearTimeout(timer);
    },[phase]);
    useLayoutEffect(()=>{
        if(open && heading.current){
            heading.current.focus({preventScroll:true});
            heading.current.scrollIntoView({behavior:'instant',block:'nearest'});
        }
    },[open]);

    const hero=data.sections?.find(s=>s.type==='hero');
    const names=<>{data.bride}<em>&amp;</em>{data.groom}</>;
    const monogram=[data.bride.trim()[0],data.groom.trim()[0]].join(' · ');
    const photo=edition==='portrait' && data.couplePhoto ? data.couplePhoto : art;
    return <div className={'ec ec-'+edition} data-phase={phase}>
        {!open ? <div className="ec-cover">
            <img className="ec-cover-art" src={photo} alt=""/>
            <div className="ec-cover-copy">
                <p className="ec-label">Engagement invitation</p>
                <h1>{names}</h1>
                <p className="ec-date">{data.weddingDate}</p>
            </div>
            <button className="ec-open" type="button" disabled={phase==='opening'} onClick={unseal}>
                <span className="ec-envelope" aria-hidden="true"><i className="ec-note">{monogram}</i><i className="ec-panel"/><i className="ec-wing"/><i className="ec-medal"><Mark/></i></span>
                <span className="ec-action">{action}</span>
            </button>
        </div> : <>
            <div className="ec-hero">
                <img className="ec-hero-art" src={photo} alt={photo===data.couplePhoto?data.bride+' and '+data.groom:''}/>
                <div className="ec-inscription">
                    <Mark size={28} aria-hidden="true"/>
                    {hero?.payload.invocation && <p>{hero.payload.invocation}</p>}
                    {hero?.payload.intro && <p className="ec-label">{hero.payload.intro}</p>}
                    <h1 ref={heading} tabIndex={-1}>{names}</h1>
                    <p className="ec-date">{data.weddingDate}</p>
                    {data.venue && <p className="ec-place">{data.venue}</p>}
                </div>
            </div>
            <div className="legacy-content ec-programme" ref={body}>
                {edition!=='portrait' && data.couplePhoto && <figure className="ec-photo"><img loading="lazy" src={data.couplePhoto} alt={data.bride+' and '+data.groom}/></figure>}
                <LegacyStream data={{...data,sections:data.sections?.filter(s=>s!==hero)}}/>
                {data.features?.music && data.musicUrl && <MusicButton src={data.musicUrl}/>}
            </div>
        </>}
    </div>;
}

