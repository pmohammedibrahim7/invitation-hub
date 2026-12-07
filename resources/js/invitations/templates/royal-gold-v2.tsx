import type { CSSProperties } from 'react';
import type { InvitationRenderData } from './renderer';

export default function RoyalGoldGarden({ bride, groom, weddingDate, venue, accent, embedded }: InvitationRenderData) {
    const Heading = embedded ? 'h2' : 'h1';
    return <article className="royal-gold-garden" style={{ '--royal-accent': accent } as CSSProperties}>
        <p className="royal-gold-kicker">The wedding of</p>
        <Heading>{bride} <span>&amp;</span> {groom}</Heading>
        <div className="royal-gold-rule" aria-hidden="true" />
        <p className="royal-gold-date">{weddingDate}</p>
        {venue && <p>{venue}</p>}
    </article>;
}
