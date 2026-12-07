import {useEffect, useRef, useState, type ReactNode} from 'react';
import {CalendarDays, ChevronDown, Flower2, Gem, MapPin, Pause, Play, RotateCcw, Sparkles} from 'lucide-react';
import ExternalFrame from '../../../privacy/ExternalFrame';
import {SectionHeading} from '../../SectionHeading';
import {MusicButton} from '../../MusicButton';
import {directions, eventTypes, mapEmbed} from '../eventData';
import type {InvitationRenderData} from '../renderer';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource/amiri/arabic-400.css';
import './cinematic.css';
import CinematicGate, {type Intro} from './CinematicGate';

type Section = NonNullable<InvitationRenderData['sections']>[number];
type Collection = 'muslim' | 'hindu' | 'christian' | 'modern';
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const field = (section: Section | undefined, key: string) =>
    typeof section?.payload[key] === 'string' ? String(section.payload[key]) : '';

const openingWords: Record<Collection, string> = {
    muslim: 'The Nikah celebration of',
    hindu: 'The wedding celebrations of',
    christian: 'Together in marriage',
    modern: 'An invitation to celebrate',
};

function Countdown({date}: {date?: string}) {
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const interval = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(interval);
    }, []);
    const seconds = Math.floor((Date.parse(date ?? '') - now) / 1000);
    if (!Number.isFinite(seconds)) return null;
    if (seconds <= 0) return <p>Our celebration has begun.</p>;
    return <div className="cinematic-clock" role="timer" aria-label="Time until the wedding">
        {[[Math.floor(seconds / 86400), 'Days'], [Math.floor(seconds / 3600) % 24, 'Hours'], [Math.floor(seconds / 60) % 60, 'Minutes'], [seconds % 60, 'Seconds']].map(([value, label]) =>
            <div key={label}><strong>{String(value).padStart(2, '0')}</strong><span>{label}</span></div>)}
    </div>;
}

function Chapter({section, children, className = ''}: {section: Section; children: ReactNode; className?: string}) {
    return <section className={'cinematic-chapter '+className}>
        <Flower2 className="cinematic-chapter-mark" size={19} aria-hidden="true"/>
        <SectionHeading section={section}/>
        {children}
    </section>;
}

function Event({section, data}: {section: Section; data: InvitationRenderData}) {
    const date = field(section, 'date');
    const calendar = date && new Date(date+'T12:00:00Z');
    const eventDate = calendar && Number.isFinite(calendar.valueOf())
        ? new Intl.DateTimeFormat('en-GB', {dateStyle:'long', timeZone:'UTC'}).format(calendar) : date;
    const time = field(section, 'time');
    const venue = field(section, 'venue');
    const address = field(section, 'address');
    const place = [venue, address].filter(Boolean).join(', ');
    return <Chapter section={section} className="cinematic-event">
        <p className="cinematic-event-line"><CalendarDays size={16} aria-hidden="true"/>
            <time dateTime={date+(time?'T'+time:'')}>{eventDate}{time&&' · '+time}</time>
        </p>
        {place&&<p className="cinematic-event-line"><MapPin size={16} aria-hidden="true"/><span><strong>{venue}</strong>{address&&<span>{address}</span>}</span></p>}
        {field(section,'dress_code')&&<p>{field(section,'dress_code')}</p>}
        {data.features?.google_maps && (place || field(section,'map_url')) &&
            <a className="cinematic-pill" href={directions(section.payload,place)} target="_blank" rel="noopener noreferrer">Get directions</a>}
    </Chapter>;
}

function NativeAnchor({kind, preview}: {kind: 'rsvp' | 'film'; preview?: boolean}) {
    const host = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const target = kind === 'rsvp' ? document.getElementById('native-rsvp')
            : document.querySelector<HTMLVideoElement>('.invitation-page > .invitation-card video')?.closest('.invitation-card');
        const previousParent = target?.parentNode;
        if (!target || !previousParent || !host.current) return;
        const marker = document.createComment('native invitation section');
        previousParent.insertBefore(marker, target);
        host.current.appendChild(target);
        return () => { marker.replaceWith(target); };
    }, [kind]);
    return <div ref={host} className="cinematic-native">
        {preview&&kind==='rsvp'&&<p>RSVP can be enabled for your guests.</p>}
    </div>;
}

function Ambient({burst = false}: {burst?: boolean}) {
    const pieces = burst ? 34 : 23;
    return <div aria-hidden="true" className={burst?'cinematic-particles is-burst':'cinematic-particles'}>
        {Array.from({length:pieces}, (_,i) => <i key={i} data-leaf={i%3} style={{
            '--x':`${(i*37+11)%100}%`, '--drift':`${(i*41)%140-70}px`, '--spin':`${(i*103)%500-250}deg`,
            '--delay':`${burst?(i%7)*.04:-(i*13%26)}s`, '--duration':`${burst?1.35+(i%8)*.1:12+i%13}s`,
            '--size':`${4+(i*7)%9}px`, '--burst-x':`${(i*71)%128-64}vw`, '--burst-y':`${(i*53)%75-42}vh`,
        } as React.CSSProperties}/>)}
    </div>;
}

export default function CinematicInvitation({data,intro,collection}: {data: InvitationRenderData; intro: Intro; collection: Collection}) {
    const [gate,setGate] = useState<'sealed'|'opening'|'opened'>(data.embedded?'opened':'sealed');
    const [playing,setPlaying] = useState(false);
    const [celebrating,setCelebrating] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);
    const dialog = useRef<HTMLDialogElement>(null);
    const replay = useRef<HTMLButtonElement>(null);
    const sections = data.sections ?? [];
    const hero = sections.find(section=>section.type==='hero');
    const prayer = sections.find(section=>section.type==='bismillah');
    const events = sections.filter(section=>eventTypes.includes(section.type));
    const venueSection = sections.find(section=>section.type==='venue');
    const pairs = events.map(section=>({
        name:field(section,'venue'), address:field(section,'address'), payload:section.payload,
    })).filter(location=>location.name||location.address);
    const locations = [...new Map(pairs.map(location=>[[location.name,location.address].join(', '),location])).entries()];
    const couple = `${data.groom} & ${data.bride}`;
    const initials = `${Array.from(data.groom)[0]??''} & ${Array.from(data.bride)[0]??''}`;

    useEffect(() => {
        const cover = dialog.current;
        if (!cover || gate === 'opened') return;
        if (!cover.open) cover.showModal();
        const old = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = old; };
    }, [gate]);

    function enter() {
        dialog.current?.close();
        setGate('opened');
        requestAnimationFrame(()=>{ (heading.current ?? replay.current)?.focus({preventScroll:true}); });
    }

    useEffect(() => {
        if (gate !== 'opening') return;
        const timeout = window.setTimeout(enter, 1480);
        return () => window.clearTimeout(timeout);
    }, [gate]);

    function open() {
        if (gate !== 'sealed') return;
        if (reducedMotion()) { enter(); return; }
        setCelebrating(intro !== 'aurelia');
        setGate('opening');
    }

    useEffect(() => {
        if (!celebrating) return;
        const timer = window.setTimeout(()=>setCelebrating(false), 2400);
        return () => window.clearTimeout(timer);
    }, [celebrating]);

    useEffect(() => {
        if (!playing) return;
        let frame = 0;
        let last = performance.now();
        let position = window.scrollY;
        const stop = () => setPlaying(false);
        const stopOnInteraction = (event: Event) => {
            if (event.target instanceof Element && event.target.closest('.cinematic-film,.cinematic-stop-film')) return;
            stop();
        };
        function advance(now: number) {
            const bottom = document.documentElement.scrollHeight - window.innerHeight;
            position = Math.min(bottom, position + Math.min(now-last, 50) * .063);
            last = now;
            window.scrollTo({top:position, behavior:'instant'});
            if (position >= bottom - 1) { stop(); return; }
            frame = requestAnimationFrame(advance);
        }
        const interactions = ['wheel','touchstart','keydown','pointerdown'];
        for (const event of interactions) window.addEventListener(event, stopOnInteraction, {passive:true});
        frame = requestAnimationFrame(advance);
        return () => {
            cancelAnimationFrame(frame);
            for (const event of interactions) window.removeEventListener(event, stopOnInteraction);
        };
    }, [playing]);

    function chapter(section: Section) {
        if (section.type === 'hero') return <section className="cinematic-hero" key={section.id}>
            <div className="cinematic-hero-flora" aria-hidden="true"/>
            <div className="cinematic-hero-paper">
                <Gem size={22} aria-hidden="true"/>
                {field(section,'invocation')&&<p>{field(section,'invocation')}</p>}
                <p className="cinematic-eyebrow">{openingWords[collection]}</p>
                <h1 ref={heading} tabIndex={-1}>{data.groom} <em>&amp;</em> {data.bride}</h1>
                <time dateTime={data.countdownAt}>{data.weddingDate}</time>
                {field(section,'intro')&&<p>{field(section,'intro')}</p>}
                {events.length>0&&<a className="cinematic-jump" href="#cinematic-celebrations"><ChevronDown size={21} aria-hidden="true"/>Celebrations</a>}
            </div>
        </section>;
        if (eventTypes.includes(section.type)) return <div key={section.id} id={events[0]?.id===section.id?'cinematic-celebrations':undefined}><Event section={section} data={data}/></div>;
        if (section.type === 'countdown') return <Chapter key={section.id} section={section} className="cinematic-countdown"><Countdown date={data.countdownAt}/></Chapter>;
        if (section.type === 'venue') return locations.length ? <Chapter key={section.id} section={section} className="cinematic-venue">
            {locations.map(([place,location])=><div key={place} className="cinematic-location">
                <strong>{location.name}</strong>{location.address&&<p>{location.address}</p>}
                <ExternalFrame src={mapEmbed(location.payload,place)} title={'Map to '+(location.name||location.address)} height={235} loading="lazy"/>
                <a className="cinematic-pill" href={directions(location.payload,place)} target="_blank" rel="noopener noreferrer">Get directions</a>
            </div>)}
        </Chapter> : data.mapUrl&&data.venue ? <Chapter key={section.id} section={section} className="cinematic-venue">
            <strong>{data.venue}</strong>{data.address&&<p>{data.address}</p>}
            <ExternalFrame src={mapEmbed({map_url:data.mapUrl},data.venue)} title={'Map to '+data.venue} height={235} loading="lazy"/>
        </Chapter> : null;
        if (section.type === 'rsvp_block') return data.demo||data.rsvp?.call||data.rsvp?.whatsapp||data.rsvp?.form
            ? <Chapter key={section.id} section={section}><NativeAnchor kind="rsvp" preview={data.demo}/></Chapter> : null;
        if (section.type === 'wedding_film') return <NativeAnchor key={section.id} kind="film"/>;
        if (section.type === 'closing') return <Chapter key={section.id} section={section} className="cinematic-closing">
            <p>{field(section,'message')}</p><strong>{couple}</strong>
        </Chapter>;
        if (section.type === 'blessings') {
            const families = [field(section,'groom_family')||data.groomParents,field(section,'bride_family')||data.brideParents].filter(Boolean);
            return families.length ? <Chapter key={section.id} section={section}>{families.map((name,index)=><p key={index}>{name}</p>)}</Chapter> : null;
        }
        if (['bismillah','dua_1','dua_2','scripture'].includes(section.type)) return <Chapter key={section.id} section={section} className="cinematic-verse">
            {field(section,'arabic')&&<p lang="ar" dir="rtl" className="cinematic-arabic">{field(section,'arabic')}</p>}
            {['meaning','verse','reference'].map(key=>field(section,key)&&<p key={key}>{field(section,key)}</p>)}
        </Chapter>;
        const names = section.payload.names;
        const link = field(section,'url');
        return <Chapter key={section.id} section={section}>
            {['message','content','note'].map(key=>field(section,key)&&<p key={key}>{field(section,key)}</p>)}
            {Array.isArray(names)&&<ul>{names.map((name,index)=><li key={index}>{name}</li>)}</ul>}
            {section.type==='livestream'&&/^https:\/\//i.test(link)&&<a className="cinematic-pill" href={link} target="_blank" rel="noopener noreferrer">Watch the ceremony</a>}
        </Chapter>;
    }

    return <div className="cinematic-invitation" data-cinematic-intro={intro} data-cinematic-collection={collection}>
        {!data.embedded&&gate==='opened'&&<Ambient/>}
        {!data.embedded&&gate!=='opened'&&<CinematicGate dialog={dialog} intro={intro} couple={couple} initials={initials}
            date={data.weddingDate} invocation={field(prayer,'arabic')||field(hero,'invocation')} opening={gate==='opening'}
            open={open} skip={enter} particles={<><Ambient/>{celebrating&&<Ambient burst/>}</>}/>}
        {!data.embedded&&<nav className="cinematic-nav" aria-label="Invitation controls">
            <span>{initials}</span>
            <div>
                {venueSection&&(locations.length>0||data.mapUrl&&data.venue)&&<a href="#cinematic-venue">Venues</a>}
                <button type="button" onClick={()=>setPlaying(value=>!value)} aria-pressed={playing} className="cinematic-film">
                    {playing?<Pause size={15} aria-hidden="true"/>:<Play size={15} aria-hidden="true"/>}{playing?'Pause film':'Play film'}
                </button>
                <button type="button" ref={replay} aria-label="Replay invitation opening" onClick={()=>{setPlaying(false);setGate('sealed')}}><RotateCcw size={16} aria-hidden="true"/></button>
            </div>
        </nav>}
        {playing&&<button className="cinematic-stop-film" type="button" onClick={()=>setPlaying(false)}><Pause size={16} aria-hidden="true"/>Pause film</button>}
        {!hero&&<h1 className="cinematic-plain-heading" ref={heading} tabIndex={-1}>{couple}</h1>}
        <div className="cinematic-content">
            {sections.map(section=>section.id===venueSection?.id?<div key={section.id} id="cinematic-venue">{chapter(section)}</div>:chapter(section))}
        </div>
        {!data.embedded&&data.musicUrl&&data.features?.music&&<MusicButton src={data.musicUrl}/>}
        {celebrating&&gate==='opened'&&<Ambient burst/>}
        <Sparkles className="cinematic-end-mark" size={22} aria-hidden="true"/>
    </div>;
}
