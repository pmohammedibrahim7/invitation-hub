import { useEffect, useState } from 'react';
import { Calendar, MailOpen } from 'lucide-react';
import type { InvitationRenderData } from './renderer';
import { InvitationContext, initials } from './fouzan-v1/context';
import { EnvelopeGatefold } from './fouzan-v1/EnvelopeGatefold';
import { HeroSection } from './fouzan-v1/HeroSection';
import { HangingLanterns } from './fouzan-v1/HangingLanterns';
import { GoldParticleBackground } from './fouzan-v1/GoldParticleBackground';
import { Events } from './fouzan-v1/Events';
import './fouzan-v1/scoped.css';
import './fouzan-v1/layout.css';

export default function Fouzan(data: InvitationRenderData) {
    const [opened, setOpened] = useState(Boolean(data.embedded));
    useEffect(() => {
        if (data.embedded) return;
        const seen = new Set<string>();
        const enhanced = Array.from(document.querySelectorAll<HTMLElement>('[data-section-type]')).filter(element => {
            const type = element.dataset.sectionType ?? '';
            if (['nikah', 'walima', 'reception', 'countdown'].includes(type)) return true;
            if (['bismillah', 'dua_1', 'invitation_message'].includes(type) && !seen.has(type)) { seen.add(type); return true; }
            return false;
        });
        enhanced.forEach(element => { element.hidden = true; });
        return () => enhanced.forEach(element => { element.hidden = false; });
    }, [data.embedded]);
    return <InvitationContext value={data}><div className={`fouzan-v1 ${data.embedded ? 'fv-embedded' : ''}`}>
        <div className="relative min-h-screen bg-[#FFEBEC] bg-islamic-pattern text-[#2d1720]">
            {!data.embedded && <GoldParticleBackground />}
            <HangingLanterns />
            <EnvelopeGatefold isOpen={opened} onOpen={() => setOpened(true)} />
            <nav className="fv-navigation" aria-label="Invitation navigation">
                <span className="font-serif-elegant font-bold">{initials(data)} <span className="fv-nav-label"> · Wedding invitation</span></span>
                <div><button onClick={() => setOpened(false)}><MailOpen size={14} /> Envelope</button><a href="#fv-events"><Calendar size={14} /> Events</a></div>
            </nav>
            <HeroSection onReopenEnvelope={() => setOpened(false)} />
            <Events />
        </div>
    </div></InvitationContext>;
}
