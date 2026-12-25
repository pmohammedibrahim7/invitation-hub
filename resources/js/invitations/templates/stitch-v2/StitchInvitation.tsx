import { useLayoutEffect, useRef } from 'react';
import { MusicButton } from '../../MusicButton';
import { directions, eventTypes, mapEmbed } from '../eventData';
import type { InvitationRenderData } from '../renderer';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/raleway';
import '@fontsource/amiri/arabic-400.css';
import '@fontsource-variable/source-code-pro';
import './utilities.css';
import './invitation.css';

type Section = NonNullable<InvitationRenderData['sections']>[number];
type Props = { data: InvitationRenderData; layout: string; theme: string; collection: string; eventMaps?: boolean };

function value(section: Section | undefined, key: string) {
    const result = section?.payload[key];
    return typeof result === 'string' ? result : '';
}

function write(root: ParentNode, selector: string, text: string) {
    const node = root.querySelector(selector);
    if (node) node.textContent = text;
}

function burst(host: Element, theme: string) {
    const floral = theme === 'floral-door';
    const star = theme === 'celestial';
    const count = floral ? 28 : 24;
    const colors = star ? ['#F1BF60','#B82952','#2C694E','#E07A16','#FFECCF'] : ['#B82952','#F1BF60','#5B2156','#E07A16','#2C694E'];
    for (let i = 0; i < count; i++) {
        const particle = document.createElement('span');
        particle.className = (floral ? 'burst-petal' : star ? 'star-burst-item' : 'burst-item') + ' absolute rounded-full';
        const size = star ? 7 + i % 3 * 3 : 8 + i % 4 * (floral ? 3 : 2);
        Object.assign(particle.style, {
            width: size+'px', height: (floral ? size+4 : star ? size : 10+i%4*3)+'px',
            left: (star ? 50 : floral ? 5+(i*3.3)%90 : 20+(i*2.5)%60)+'%',
            top: (star ? 48 : floral ? 10+i%5*12 : 52)+'%', backgroundColor: colors[i%colors.length],
            animationDelay: (star ? 0 : floral ? i%7*80 : i%5*60)+'ms',
        });
        const angle = 2*Math.PI*i/count;
        const distance = 90+i%4*40;
        particle.style.setProperty('--tx', (star ? Math.cos(angle)*distance : (i%2?-1:1)*(floral?15+i%6*12:20+i%6*18))+'px');
        particle.style.setProperty('--ty', Math.sin(angle)*distance+'px');
        host.append(particle);
    }
}

export default function StitchInvitation({data, layout, theme, collection, eventMaps = false}: Props) {
    const host = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        const root = host.current!;
        // The markup is a bundled design asset. Invitation values are assigned as text.
        const template = document.createElement('template');
        template.innerHTML = layout;
        for (const image of template.content.querySelectorAll('img')) {
            image.addEventListener('error', () => { image.hidden = true; }, { once:true });
        }
        root.replaceChildren(template.content);
        const sections = data.sections ?? [];
        const find = (type: string) => sections.find(s=>s.type===type);
        const hero = find('hero'), prayer = find('bismillah'), family = find('blessings');
        const events = sections.filter(s=>eventTypes.includes(s.type));
        const name = data.groom+' & '+data.bride;
        const initials = [data.groom,data.bride].map(n=>Array.from(n.trim())[0] || '').join(' & ');
        const parents = [value(family,'groom_family') || data.groomParents || '',value(family,'bride_family') || data.brideParents || ''];
        const target = root.querySelector<HTMLElement>('header[id]');
        if (!hero) target?.remove();
        const setText = (selector:string, text:string) => write(root,selector,text);
        for (const node of root.querySelectorAll('span,h1,p')) {
            if (node.childElementCount) continue;
            const text = node.textContent?.trim() ?? '';
            if (/^Z\s*&\s*A$/.test(text)) node.textContent = initials;
            if (text==='Zayd & Aaira') node.textContent = name;
            if (text.includes('14 November 2026')) node.textContent = [data.weddingDate,data.venue].filter(Boolean).join(' • ');
        }
        if (target) {
            const invocation=value(prayer,'arabic') || value(hero,'invocation');
            target.querySelectorAll('[lang="ar"]').forEach(node=>{node.textContent=invocation;if(!invocation)node.remove()});
            if (theme==='aurelia') write(target,'.font-label.uppercase.tracking-widest', value(prayer,'meaning') || 'Wedding invitation');
            if (value(hero,'intro')) write(target,'p.text-pretty',value(hero,'intro'));
        }
        root.querySelectorAll('#couple h3').forEach((node,i)=>{
            node.textContent = i===0 ? data.groom : data.bride;
            const lines=node.parentElement!.querySelectorAll('p');
            lines.forEach((line,j)=>{if(!j && parents[i])line.textContent=parents[i];else line.remove()});
        });
        const invitation = find('invitation_message');
        if (invitation) setText('#invitation p.text-pretty',value(invitation,'message'));
        else root.querySelector('#invitation')?.remove();
        const verseCard = root.querySelector('#quran');
        for (const section of sections.filter(s=>['scripture','dua_1','dua_2'].includes(s.type))) {
            const card = verseCard?.cloneNode(true) as HTMLElement | undefined;
            if (!card) break;
            card.removeAttribute('id');
            write(card,'span',section.show_name===false?'':value(section,'title') || section.label);
            write(card,'p[lang]',value(section,'arabic'));
            write(card,'p:not([lang])',[value(section,'meaning') || value(section,'verse'),value(section,'reference')].filter(Boolean).join(' · '));
            verseCard!.before(card);
        }
        verseCard?.remove();
        const eventCards = [...root.querySelectorAll('#events article')];
        if (events.length && eventCards.length) {
            const group=eventCards[0].parentElement!;
            group.replaceChildren();
            setText('#events h2','Wedding Celebrations');
            events.forEach((event,i)=>{
                const card=eventCards[i%eventCards.length].cloneNode(true) as HTMLElement;
                const title=event.show_name===false?'':value(event,'title') || event.label;
                write(card,'span:first-child',title);
                write(card,'span:nth-child(2)',value(event,'time'));
                write(card,'h3',title);
                const lines=card.querySelectorAll('p');
                if(lines[0])lines[0].textContent=value(event,'date');
                if(lines[1])lines[1].textContent=[value(event,'venue'),value(event,'address'),value(event,'dress_code')].filter(Boolean).join(' • ');
                if (eventMaps) {
                    const date = value(event, 'date');
                    const day = new Date(date + 'T12:00:00Z');
                    const dateLabel = Number.isFinite(day.valueOf())
                        ? day.toLocaleDateString('en-GB', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'})
                        : date;
                    write(card, 'span:first-child', dateLabel);
                    lines[0]?.remove();
                    const ownPlace = [value(event,'venue'), value(event,'address')].filter(Boolean).join(', ');
                    const ownUrl = value(event,'map_url');
                    const useMainVenue = !ownPlace && !ownUrl;
                    const place = useMainVenue ? [data.venue,data.address].filter(Boolean).join(', ') : ownPlace;
                    const payload = useMainVenue ? {map_url:data.mapUrl} : event.payload;
                    if (lines[1]) lines[1].textContent = [place,value(event,'dress_code')].filter(Boolean).join(' • ');
                    if (data.features?.google_maps && (place || payload.map_url)) {
                        const map = document.createElement('div');
                        map.className = 'stitch-event-location';
                        const src = mapEmbed(payload, place);
                        if (new URL(src).searchParams.get('q')) {
                            const frame = document.createElement('iframe');
                            frame.src = src;
                            frame.loading = 'lazy';
                            frame.title = [title || 'Event', place, 'location map'].filter(Boolean).join(' · ');
                            frame.referrerPolicy = 'strict-origin-when-cross-origin';
                            map.append(frame);
                        }
                        const link = document.createElement('a');
                        link.href = directions(payload, place);
                        link.target = '_blank';
                        link.rel = 'noopener noreferrer';
                        link.textContent = 'Get directions ↗';
                        map.append(link);
                        card.append(map);
                    }
                }
                group.append(card);
            });
        } else root.querySelector('#events')?.remove();
        const familyCard=root.querySelector('#family');
        if(family && familyCard){
            familyCard.querySelectorAll('h3').forEach((e,i)=>{e.textContent=parents[i];e.nextElementSibling?.remove()});
        } else familyCard?.remove();
        const venue=root.querySelector('#venue');
        const first=events.find(s=>value(s,'venue'));
        const place=data.venue || value(first,'venue');
        if (!find('venue') || !place) venue?.remove();
        else if (venue) {
            write(venue,'article h3, article header h2',place);
            write(venue,'article p',data.address || value(first,'address'));
            const link=venue.querySelector('a');
            if(link && data.features?.google_maps) link.href=directions({map_url:data.mapUrl || value(first,'map_url')},place);
            else link?.remove();
            if(!data.demo) venue.querySelector('svg.w-full')?.parentElement?.remove();
            else write(venue,'svg text',value(first,'venue'));
        }
        const closing=find('closing');
        if (!closing) root.querySelector('#blessing')?.remove();
        else {
            setText('#blessing p:not([lang])',value(closing,'message'));
            if(collection!=='muslim'){root.querySelector('#blessing [lang]')?.remove();setText('#blessing h2','Thank you');}
        }
        // Render authored text blocks using the same paper, spacing and typography.
        const known=new Set(['hero','bismillah','countdown','venue','blessings','closing','dua_1','dua_2','scripture','rsvp_block','wedding_film',...eventTypes]);
        if(root.querySelector('#invitation'))known.add('invitation_message');
        for (const section of sections.filter(s=>!known.has(s.type))){
            const block=document.createElement('section');
            block.className='px-page-margin text-center';
            if(section.show_name!==false){const h=document.createElement('h2');h.className='font-headline text-headline-md';h.textContent=value(section,'title') || section.label;block.append(h);}
            for(const key of ['message','content','note','names']){
                const content=section.payload[key];
                if(content){const p=document.createElement('p');p.textContent=Array.isArray(content)?content.join(', '):content;block.append(p);}
            }
            const footer=root.querySelector('#blessing');
            if(footer)footer.before(block);else root.querySelector('main')?.append(block);
        }
        const clock=find('countdown');
        const end=Date.parse(data.countdownAt ?? '');
        if(!clock || !Number.isFinite(end))root.querySelector('#countdown')?.remove();
        else setText('#countdown h2',clock.show_name===false?'':value(clock,'title') || clock.label);
        const digits=[...root.querySelectorAll('#countdown [id]')];
        function tick(){
            const seconds=Math.max(0,Math.floor((end-Date.now())/1000));
            const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
            digits.forEach((node,i)=>{node.textContent=String(values[i]).padStart(2,'0')});
        }
        if(digits.length)tick();
        const timer=digits.length?window.setInterval(tick,1000):undefined;
        const button=root.querySelector<HTMLButtonElement>('button[id^="open-"]');
        const overlay=root.querySelector<HTMLElement>('[id$="-overlay"]');
        const revealed=target?.querySelector<HTMLElement>('[id$="revealed-hero"],.relative.z-10.flex-col');
        const open=()=>{
            if(!overlay)return;
            if(button)button.disabled=true;
            overlay.inert=true;
            target?.classList.add('doors-opened');
            overlay.classList.add(theme==='celestial'?'portal-opened':'env-opened');
            overlay.style.pointerEvents='none';
            revealed?.classList.remove('hidden');
            revealed?.classList.add('flex');
            const particles=target?.querySelector('#burst-container,#env-burst,#star-burst');
            if(particles && !data.embedded && !matchMedia('(prefers-reduced-motion: reduce)').matches)burst(particles,theme);
            if (!data.embedded && revealed){revealed.tabIndex=-1;revealed.focus({preventScroll:true});}
        };
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        }, {threshold:0.05});
        root.querySelectorAll('.reveal-section').forEach(node=>{
            node.classList.add('is-pending');
            observer.observe(node);
        });
        button?.addEventListener('click',open,{once:true});
        if(data.embedded)open();
        return ()=>{observer.disconnect();clearInterval(timer);button?.removeEventListener('click',open);root.replaceChildren()};
    },[layout,data,theme,collection,eventMaps]);
    return <div className={'stitch-invitation stitch-'+theme+(eventMaps?' stitch-event-edition':'')}>
        <div ref={host}/>
        {!data.embedded && data.features?.music && data.musicUrl && <MusicButton src={data.musicUrl}/>}
    </div>;
}


