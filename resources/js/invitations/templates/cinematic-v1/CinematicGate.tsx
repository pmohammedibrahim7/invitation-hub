import type {ReactNode, RefObject} from 'react';
import {DoorOpen, Gem, MailOpen, Sparkles} from 'lucide-react';

export type Intro = 'aurelia' | 'floral-door' | 'wax-seal' | 'celestial';

const actions = {
    aurelia: 'Enter invitation',
    'floral-door': 'Open the floral doors',
    'wax-seal': 'Break the wax seal',
    celestial: 'Open the lantern portal',
};

function Decoration({intro,initials}: {intro: Intro; initials: string}) {
    if (intro==='wax-seal') return <span className="cinematic-envelope" aria-hidden="true">
        <span className="cinematic-envelope-back"/>
        <span className="cinematic-letter"><Gem size={21}/><strong>{initials}</strong></span>
        <span className="cinematic-flap"/>
        <span className="cinematic-envelope-pocket"/>
        <span className="cinematic-seal"><FlowerSeal/></span>
    </span>;
    if (intro==='floral-door') return <span className="cinematic-door-frame" aria-hidden="true">
        <span className="cinematic-door-leaf is-left"><i/><b/></span>
        <span className="cinematic-door-leaf is-right"><i/><b/></span>
        <span className="cinematic-seal"><DoorOpen size={23}/></span>
    </span>;
    if (intro==='celestial') return <span className="cinematic-portal" aria-hidden="true">
        <span className="cinematic-orbit"><i/><i/><i/><i/></span>
        <span className="cinematic-lantern is-left"><i/></span>
        <span className="cinematic-lantern is-right"><i/></span>
        <span className="cinematic-seal"><Sparkles size={24}/></span>
    </span>;
    return <span className="cinematic-crest" aria-hidden="true"><Gem size={32}/><strong>{initials}</strong></span>;
}

function FlowerSeal() {
    return <svg viewBox="0 0 48 48" width="36" height="36" fill="none" stroke="currentColor" aria-hidden="true">
        <path d="M24 12c6-11 17 0 9 6 12 0 12 13 1 13 7 8-5 16-10 6-6 10-17 2-10-6-11 0-11-13 1-13-8-6 3-17 9-6Z"/>
        <circle cx="24" cy="24" r="4"/><circle cx="24" cy="24" r="21" opacity=".5"/>
    </svg>;
}

export default function CinematicGate({dialog,intro,couple,initials,date,invocation,opening,open,skip,particles}: {
    dialog: RefObject<HTMLDialogElement | null>; intro: Intro; couple: string; initials: string; date: string;
    invocation: string; opening: boolean; open: () => void; skip: () => void; particles: ReactNode;
}) {
    return <dialog ref={dialog} className="cinematic-gate" data-opening={opening} aria-labelledby="cinematic-gate-title"
        onCancel={event=>{event.preventDefault();skip()}}>
        <div className="cinematic-gate-scene">
            <div className="cinematic-gate-light" aria-hidden="true"/>
            <div className="cinematic-gate-content">
                {invocation&&<p className="cinematic-invocation" dir="auto">{invocation}</p>}
                <span className="cinematic-eyebrow">Wedding invitation</span>
                <h2 id="cinematic-gate-title">{couple}</h2>
                <p className="cinematic-gate-date">{date}</p>
                {intro==='aurelia' ? <>
                    <Decoration intro={intro} initials={initials}/>
                    <button className="cinematic-gate-cta" autoFocus type="button" onClick={open} disabled={opening}>
                        <MailOpen size={17} aria-hidden="true"/>{actions[intro]}
                    </button>
                </> : <button className="cinematic-gate-trigger" autoFocus type="button" onClick={open} disabled={opening}>
                    <Decoration intro={intro} initials={initials}/>
                    <span className="cinematic-gate-cta">{actions[intro]}</span>
                </button>}
            </div>
            {particles}
        </div>
    </dialog>;
}
