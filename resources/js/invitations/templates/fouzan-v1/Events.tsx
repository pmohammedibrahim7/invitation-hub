import {directions} from '../eventData';
import { useState } from 'react';
import { Calendar, MapPin, Download, Clock } from 'lucide-react';
import { useInvitation } from './context';

export function Events() {
    const data = useInvitation();
    const [notice, setNotice] = useState('');
    const events = data.sections?.filter(section => ['event', 'nikah', 'walima', 'reception'].includes(section.type)) ?? [];
    const escape = (value: string) => value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&');
    function calendar(section: typeof events[number]) {
        const p = section.payload;
        const day = String(p.date).replaceAll('-', '');
        const end = new Date(String(p.date) + 'T00:00:00Z');
        end.setUTCDate(end.getUTCDate() + 1);
        const nextDay = end.toISOString().slice(0, 10).replaceAll('-', '');
        // An all-day entry avoids converting a venue-local time into the guest's timezone.
        // The exact local ceremony time/timezone is included in the description.
        const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Invitation Hub//Wedding//EN', 'BEGIN:VEVENT',
            `UID:${section.id}-${day}@invitation-hub`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
            `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${nextDay}`, `SUMMARY:${escape(`${section.label}: ${data.groom} & ${data.bride}`)}`,
            `DESCRIPTION:${escape(`${p.time ?? ''} (${data.timezone ?? ''})`)}`, `LOCATION:${escape(`${p.venue ?? ''}, ${p.address ?? ''}`)}`,
            'END:VEVENT', 'END:VCALENDAR'];
        const url = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' }));
        const a = document.createElement('a'); a.href = url; a.download = `${section.type}.ics`; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    return <section id="fv-events" className="fv-events">
        {events.length > 0 && <><header><span className="font-arabic text-2xl" lang="ar">بَرَكَاتُ الزَّوَاج</span><h2 className="font-serif-elegant gold-text-shimmer">Program of auspicious events</h2><p>Please join us in celebration and prayer.</p></header>
        <div className="fv-event-grid">{events.map(section => {
            const p = section.payload;
            const location = [p.venue, p.address].filter(Boolean).join(', ');
            const google = new URL('https://calendar.google.com/calendar/render');
            const end = new Date(String(p.date) + 'T00:00:00Z'); end.setUTCDate(end.getUTCDate() + 1);
            google.search = new URLSearchParams({action: 'TEMPLATE', text: `${section.label}: ${data.groom} & ${data.bride}`, dates: `${String(p.date).replaceAll('-', '')}/${end.toISOString().slice(0,10).replaceAll('-', '')}`, details: `${p.time ?? ''} (${data.timezone ?? ''})`, location}).toString();
            return <article key={section.id} className="fv-event-card"><span className="fv-badge">{section.label}</span><h3>{section.show_name!==false ? String(p.title || (section.type === 'nikah' ? 'The Sacred Nikah Ceremony' : section.type === 'walima' ? 'Dawat-e-Valima Reception' : 'Wedding Reception')) : null}</h3>
                <div className="fv-event-details"><p><Calendar size={16}/>{String(p.date)}</p>{p.time && <p><Clock size={16}/>{String(p.time)} ({data.timezone})</p>}<p><MapPin size={16}/><span><strong>{String(p.venue ?? '')}</strong><br/>{String(p.address ?? '')}</span></p></div>
                <div className="fv-event-actions"><a href={google.href} target="_blank" rel="noreferrer">Google Calendar</a><button onClick={() => calendar(section)}><Download size={14}/> iCal (.ics)</button>
                    {location && data.features?.google_maps && <a href={directions(p,location)} target="_blank" rel="noreferrer">Directions</a>}
                    {location && <button onClick={async () => { try { await navigator.clipboard.writeText(location); setNotice('Venue copied.'); } catch { setNotice('Please select and copy the venue address above.'); } }}>Copy venue</button>}
                </div></article>;
        })}</div><p role="status">{notice}</p></>}
    </section>;
}
