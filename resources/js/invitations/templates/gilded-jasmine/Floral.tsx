import {useEffect, useState} from 'react';
import type {InvitationRenderData} from '../renderer';
import {directions, mapEmbed, eventTypes} from '../eventData';
import {SectionHeading} from '../../SectionHeading';
import {MusicButton} from '../../MusicButton';
import '@fontsource/cinzel/latin-400.css';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource/amiri/arabic-400.css';
import './floral.css';

function Countdown({date}: {date:string}) {
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, []);
    const seconds = Math.floor((Date.parse(date) - now) / 1000);
    if (!Number.isFinite(seconds) || seconds <= 0) return null;
    const values = [Math.floor(seconds/86400), Math.floor(seconds/3600)%24, Math.floor(seconds/60)%60, seconds%60];
    return <div className="gj-clock">{['Days','Hours','Minutes','Seconds'].map((unit,i) =>
        <span key={unit}><strong>{values[i]}</strong>{unit}</span>)}</div>;
}

export default function Floral({data}: {data:InvitationRenderData}) {
    const sections = data.sections ?? [];
    return <div className="gilded-jasmine">
        <header className="gj-cover"><div className="gj-frame">
            <span className="gj-monogram">{data.groom[0]} · {data.bride[0]}</span>
            <p className="gj-label">Together with our families</p>
            <h1>{data.groom}<i>&amp;</i>{data.bride}</h1>
            <p className="gj-date">{data.weddingDate}</p><p>{data.venue}</p>
            {sections.some(s => eventTypes.includes(s.type)) && <a className="gj-button" href={'#gj-'+sections.find(s=>eventTypes.includes(s.type))!.id}>View celebrations</a>}
        </div></header>
        <div className="gj-pages">{sections.map(section => {
            const p = section.payload;
            if (eventTypes.includes(section.type)) {
                const place = [p.venue,p.address].filter(Boolean).join(', ');
                return <article className="gj-panel" key={section.id} id={'gj-'+section.id}>
                    <SectionHeading section={section}/><p className="gj-label">{String(p.date || '')} · {String(p.time || '')}</p>
                    <p>{place}</p>{place && data.features?.google_maps && <>
                        <iframe title={section.label+' location'} loading="lazy" src={mapEmbed(p,place)} />
                        <a className="gj-button" href={directions(p,place)} target="_blank" rel="noreferrer">Directions</a></>}
                </article>;
            }
            if (section.type==='countdown' && data.countdownAt) return <Countdown key={section.id} date={data.countdownAt}/>;
            if (section.type==='blessings') return <section className="gj-panel" key={section.id}>
                <SectionHeading section={section}/><p>{String(p.groom_family||data.groomParents||'')}</p><p>{String(p.bride_family||data.brideParents||'')}</p></section>;
            if (section.type==='hero'||section.type==='closing') return null;
            return <section className="gj-panel" key={section.id}><SectionHeading section={section}/>
                {p.arabic && <p className="gj-arabic" lang="ar" dir="rtl">{String(p.arabic)}</p>}
                {['meaning','verse','reference','content','message'].map(k => p[k] && <p key={k}>{String(p[k])}</p>)}
                {Array.isArray(p.names) && <p>{p.names.join(' · ')}</p>}
            </section>;
        })}</div>
        <footer>{String(sections.find(s=>s.type==='closing')?.payload.message || 'With love and gratitude')}<p>{data.groom} &amp; {data.bride}</p></footer>
        {!data.embedded && data.musicUrl && data.features?.music && <MusicButton src={data.musicUrl}/>}
    </div>;
}
