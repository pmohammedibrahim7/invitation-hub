import {mountPrayerHeadings} from '../../SectionHeading';
import { useLayoutEffect, useMemo, useRef } from 'react';
import type { InvitationRenderData } from '../renderer';
import { animateRings, animateStory } from './motion';
import './platform.css';

type Props = { data: InvitationRenderData; markup: string; variant: 'engagement-rings-v1' | 'nikah-storybook-v1' };
const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));

export default function StudioTemplate({data, markup, variant}: Props) {
    const root = useRef<HTMLDivElement>(null);
    const html = useMemo(() => {
        const section = (type: string) => data.sections?.find(s => s.type === type)?.payload ?? {};
        const custom = (title: string) => data.sections?.find(s => s.type === 'custom' && s.payload.title === title)?.payload.content ?? '';
        const date = new Date(data.countdownAt ?? '');
        const fmt = (options: Intl.DateTimeFormatOptions) => Number.isFinite(date.getTime()) ? date.toLocaleDateString('en-GB', {...options, timeZone: data.timezone ?? 'UTC'}) : data.weddingDate;
        const nikah = section('nikah'), walima = section('walima'), prayer = section('dua_1');
        const mobile = data.rsvp?.mobile?.replace(/\D/g,'') ?? '';
        const rsvpUrl = data.demo ? data.inquiryUrl : data.rsvp?.whatsapp && /^[1-9]\d{6,14}$/.test(mobile) ? `https://wa.me/${mobile}?text=${encodeURIComponent(`RSVP for ${data.groom} & ${data.bride}`)}` : data.rsvp?.call && /^[1-9]\d{6,14}$/.test(mobile) ? `tel:+${mobile}` : '#native-rsvp';
        const values: Record<string, unknown> = {
            groom: data.groom, bride: data.bride, groomInitial:data.groom[0], brideInitial:data.bride[0],
            date: data.weddingDate, time: data.weddingTime, venue:data.venue, address:data.address,
            weekday:fmt({weekday:'long'}), day:fmt({day:'numeric'}), monthYear:fmt({month:'long',year:'numeric'}),
            groomParents:data.groomParents, brideParents:data.brideParents, hosts:custom('Hosts') || [data.groomParents,data.brideParents].filter(Boolean).join(' & '),
            nikahDate:nikah.date ? new Date(String(nikah.date)+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}) : data.weddingDate, nikahTime:nikah.time ?? data.weddingTime,
            walimaDate:walima.date ? new Date(String(walima.date)+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}) : '', walimaTime:walima.time, bismillahArabic:section('bismillah').arabic,
            bismillahMeaning:section('bismillah').meaning, message:section('invitation_message').message,
            story:custom('Our story'), duaArabic:prayer.arabic, duaMeaning:prayer.meaning,
            dressTitle:custom('Dress code').toString().split('\n')[0], dressBody:custom('Dress code').toString().split('\n').slice(1).join('\n'),
            eventNote:custom('Evening note'), familyNote:custom('Family note'), replyBy:custom('Reply by'),
            rsvpUrl, mapUrl:data.mapUrl || '#',
            shortDate:fmt({day:'numeric',month:'short',year:'numeric'}),
            dottedDate:fmt({day:'2-digit',month:'2-digit',year:'numeric'}).replaceAll('/',' · '),
            when:`${fmt({weekday:'long'})} · ${fmt({day:'numeric',month:'long',year:'numeric'})} · ${data.address || data.venue || ''}`,
            eventTime:Number.isFinite(date.getTime()) ? date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:data.timezone ?? 'UTC'}).toLowerCase() : data.weddingTime,
        };
        return markup.replace(/\{\{(\w+)\}\}/g, (_, key: string) => escape(values[key]));
    }, [data, markup]);

    useLayoutEffect(() => {
        const host = root.current;
        if (!host) return;
        const cleanups: Array<() => void> = [];
        cleanups.push(mountPrayerHeadings(host,data.sections));
        const has = (type: string) => data.sections?.some(s => s.type === type) ?? false;
        const hide = (selector: string, hidden: boolean) => host.querySelectorAll<HTMLElement>(selector).forEach(el => {el.hidden = hidden;});
        const seen = new Set<string>();
        const handled = variant === 'engagement-rings-v1' ? ['countdown'] : ['bismillah','invitation_message','nikah','walima','dua_1','countdown'];
        const handledCustom = variant === 'engagement-rings-v1' ? ['Dress code','Evening note','Family note','Reply by'] : ['Our story','Hosts'];
        const native = data.embedded ? [] : Array.from(document.querySelectorAll<HTMLElement>('[data-section-type]')).filter(el => {
            const type = el.dataset.sectionType ?? '';
            const customTitle = data.sections?.find(s => s.type === 'custom' && s.payload.title && el.querySelector('h2')?.textContent === s.payload.title)?.payload.title;
            if (type === 'custom' && handledCustom.includes(String(customTitle))) return true;
            if (!handled.includes(type) || seen.has(type)) return false;
            seen.add(type); return true;
        });
        native.forEach(el => {el.hidden = true;});
        cleanups.push(() => native.forEach(el => {el.hidden = false;}));
        if (!data.embedded && data.features?.parents && (data.groomParents || data.brideParents)) {
            document.querySelectorAll<HTMLElement>('[data-native-parents]').forEach(el => { el.hidden = true; cleanups.push(() => {el.hidden = false;}); });
        }
        if (data.demo && !data.embedded) {
            const back = document.createElement('a'); back.className = 'back-link'; back.href = '/templates'; back.textContent = '← All designs';
            host.append(back); cleanups.push(() => back.remove());
        }
        hide('[data-parents]', !data.features?.parents || (!data.groomParents && !data.brideParents));
        hide('[data-count-section]', !has('countdown'));
        hide('[data-dua-section]', !has('dua_1'));
        hide('.invocation,.invocation-sub', !has('bismillah'));
        // The prayer translation shares a class with the Bismillah translation.
        hide('[data-dua-section] .invocation-sub', !has('dua_1'));
        hide('.wood-invite .lead', !has('invitation_message'));
        hide('[data-story-section]', !data.sections?.some(s => s.type === 'custom' && s.payload.title === 'Our story'));
        hide('[data-custom="dress_code"]', !data.sections?.some(s => s.type === 'custom' && s.payload.title === 'Dress code'));
        hide('[data-map-link]', !data.features?.google_maps || !data.mapUrl);
        hide('[data-rsvp-section]', !data.features?.rsvp || (!data.demo && !(data.rsvp?.form || data.rsvp?.call || data.rsvp?.whatsapp)));
        host.querySelectorAll<HTMLElement>('[data-rsvp-link]').forEach(el => {
            el.textContent = data.demo ? 'Create your invitation' : data.rsvp?.whatsapp ? 'RSVP on WhatsApp' : data.rsvp?.call ? 'Call to RSVP' : 'Respond to invitation';
        });
        if (variant === 'nikah-storybook-v1') {
            // Remove only the unused event copy, leaving the original floral frame intact.
            const titles = host.querySelectorAll<HTMLElement>('.nb-title');
            titles.forEach(title => {
                const type = title.classList.contains('sm') ? 'walima' : 'nikah';
                if (has(type)) return;
                title.hidden = true;
                let next = title.nextElementSibling as HTMLElement | null;
                while (next && !next.matches('.nb-title,.nb-rule,.nb-kicker')) { next.hidden = true; next = next.nextElementSibling as HTMLElement | null; }
            });
            hide('.flower-box', !has('nikah') && !has('walima'));
        }
        const music = data.musicUrl ? new Audio(data.musicUrl) : null;
        if (music) {
            music.loop = true; music.preload = 'none';
            const button = document.createElement('button'); button.className = 'music-toggle paused'; button.type = 'button'; button.setAttribute('aria-label','Play music'); button.setAttribute('aria-pressed','false');
            button.innerHTML = variant === 'engagement-rings-v1'
                ? '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><g fill="currentColor"><rect class="bar" x="3" y="4" width="2.6" height="12" rx="1.3"/><rect class="bar" x="8.7" y="4" width="2.6" height="12" rx="1.3"/><rect class="bar" x="14.4" y="4" width="2.6" height="12" rx="1.3"/></g></svg>'
                : '<span class="music-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
            button.onclick = async () => {
                if (!music.paused) { music.pause(); } else { try { await music.play(); } catch { button.setAttribute('aria-label','Music unavailable'); return; } }
                button.classList.toggle('on',!music.paused); button.classList.toggle('paused',music.paused);
                button.setAttribute('aria-label',music.paused?'Play music':'Pause music'); button.setAttribute('aria-pressed',String(!music.paused));
            };
            host.append(button); cleanups.push(() => {music.pause();music.removeAttribute('src');button.remove();});
        }
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        host.querySelectorAll('.rv,.reveal,.kin').forEach(el => {
            if (reduced || data.embedded) el.classList.add('in');
        });
        const observer = new IntersectionObserver(entries => entries.forEach(entry => {if(entry.isIntersecting){entry.target.classList.add('in');observer.unobserve(entry.target);}}), {threshold:.08});
        if (!reduced && !data.embedded) host.querySelectorAll('.rv,.reveal,.kin').forEach(el=>observer.observe(el));
        cleanups.push(()=>observer.disconnect());
        const target = Date.parse(data.countdownAt ?? '');
        const tick = () => {
            const seconds = Number.isFinite(target) ? Math.max(0,Math.floor((target-Date.now())/1000)) : 0;
            const parts = [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
            for (const [index, id] of ['cd-days','cd-hours','cd-mins','cd-secs'].entries()) {const el=host.querySelector('#'+id); if(el)el.textContent=String(parts[index]).padStart(2,'0');}
            const days=host.querySelector('#cd-d'), hms=host.querySelector('#cd-hms'); if(days) days.textContent=String(parts[0]); if(hms)hms.textContent=parts.slice(1).map(n=>String(n).padStart(2,'0')).join(' : ');
        };
        tick(); const timer=window.setInterval(tick,1000); cleanups.push(()=>clearInterval(timer));
        cleanups.push(variant === 'engagement-rings-v1' ? animateRings(host,Boolean(data.embedded)||reduced) : animateStory(host,Boolean(data.embedded)||reduced));
        return () => cleanups.reverse().forEach(clean=>clean());
    }, [data, variant, html]);
    // markup is an audited, deployment-owned static file. All variable values above are HTML escaped.
    return <div ref={root} className={`${variant} js studio-design${data.embedded ? ' studio-embedded shot' : ''}`} dangerouslySetInnerHTML={{__html:html}}/>;
}
