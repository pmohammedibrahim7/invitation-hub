import type { CSSProperties } from 'react';
import type { InvitationRenderData } from './renderer';

export default function RoyalGoldClassic({ bride, groom, weddingDate, venue, accent, embedded }: InvitationRenderData) {
    const Heading = embedded ? 'h2' : 'h1';
    return <article className="royal-gold-classic" style={{ '--royal-accent': accent } as CSSProperties}>
        <p className="royal-gold-kicker">Together with their families</p>
        <Heading>{bride} <span>&amp;</span> {groom}</Heading>
        <p className="royal-gold-date">{weddingDate}</p>
        {venue && <p>{venue}</p>}
    </article>;
}
