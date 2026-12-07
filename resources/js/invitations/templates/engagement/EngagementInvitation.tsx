import {useEffect, useRef, useState} from 'react';
import {Asterisk, Citrus, Orbit, Sun} from 'lucide-react';
import {LegacyStream} from '../LegacyContent';
import {MusicButton} from '../../MusicButton';
import {useInvitationMotion} from '../../useInvitationMotion';
import type {InvitationRenderData} from '../renderer';
import './engagement.css';

const editions = {
    orbit: {name: 'Sidereal Letter', mark: Orbit, action: 'Turn the celestial dial'},
    opera: {name: 'Vermillion Opera', mark: Sun, action: 'Unfold the theatre doors'},
    post: {name: 'Citron Post', mark: Citrus, action: 'Unseal the orchard letter'},
};

export default function EngagementInvitation({design, data}: {design:keyof typeof editions; data:InvitationRenderData}) {
    const {name, mark:Mark, action}=editions[design];
    const [phase,setPhase]=useState<'sealed'|'opening'|'reading'>('sealed');
    const opened=phase==='reading';
    function openLetter() {
        if(phase==='sealed') setPhase(window.matchMedia('(prefers-reduced-motion: reduce)').matches?'reading':'opening');
    }
    useEffect(()=>{
        if(phase!=='opening') return;
        // Also finish if a host stylesheet suppresses the cover animation.
        const timer=window.setTimeout(()=>setPhase('reading'),1700);
        return ()=>window.clearTimeout(timer);
    },[phase]);
    const heading=useRef<HTMLHeadingElement>(null);
    const stream=useRef<HTMLDivElement>(null);
    useInvitationMotion(stream,opened,data);
    useEffect(()=>{if(opened && heading.current){
        heading.current.focus({preventScroll:true});
        heading.current.scrollIntoView({block:'nearest',behavior:'instant'});
    }},[opened]);
    const sections=data.sections??[];
    const introduction=sections.find(s=>s.type==='hero');
    const intro=[introduction?.payload.invocation,introduction?.payload.intro].filter(Boolean).join(' · ');
    const monogram=[data.bride.trim()[0],data.groom.trim()[0]].filter(Boolean).join(' · ');

    return <div className={'eng-letter eng-'+design} data-open={opened} data-phase={phase}>
        {!opened && <div className="eng-stage" onAnimationEnd={event=>{
            if(phase==='opening' && event.target===event.currentTarget && event.animationName==='eng-dismiss') setPhase('reading');
        }}>
            <div aria-hidden="true" className="eng-engraving"><i/><i/><i/></div>
            <div className="eng-headline">
                <span className="eng-kicker">Engagement invitation</span>
                <h1>{data.bride} <em>&amp;</em> {data.groom}</h1>
                <div className="eng-dateline">{data.weddingDate}</div>
            </div>
            <div className="eng-desk">
                <button className="eng-envelope" type="button" aria-label={action+' — open invitation'} disabled={phase!=='sealed'} onClick={openLetter}>
                    <span className="eng-insert" aria-hidden="true"><small>Engagement invitation</small>{monogram}</span>
                    <span className="eng-fold eng-left"/><span className="eng-fold eng-right"/>
                    <span className="eng-seal"><Mark aria-hidden="true"/></span>
                </button>
                <button className="eng-action" disabled={phase!=='sealed'} onClick={openLetter}>{action} <span aria-hidden="true">↗</span></button>
            </div>
            <div className="eng-signature"><span>{name}</span><Asterisk size={16}/><span>{data.venue}</span></div>
        </div>}
        {opened && <div ref={stream} className="legacy-content eng-programme">
            <header className="eng-paper-heading">
                <Mark aria-hidden="true" size={28}/>
                <p className="eng-kicker">Engagement invitation</p>
                <h1 ref={heading} tabIndex={-1}>{data.bride} <em>&amp;</em> {data.groom}</h1>
                {intro && <p className="eng-paper-intro">{intro}</p>}
                <div className="eng-dateline">{data.weddingDate}</div>
                {data.venue && <p>{data.venue}</p>}
            </header>
            {data.couplePhoto && <figure><img src={data.couplePhoto} alt={data.bride+' and '+data.groom} loading="lazy"/></figure>}
            <LegacyStream data={{...data,sections:sections.filter(s=>s!==introduction)}}/>
            {data.features?.music && data.musicUrl && <MusicButton src={data.musicUrl}/>}
        </div>}
    </div>;
}
