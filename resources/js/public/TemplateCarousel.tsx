import {useRef, useState, type ReactNode} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';

export default function TemplateCarousel({count, children}: {count: number; children: ReactNode}) {
    const track = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(0);

    function updatePosition() {
        const list = track.current;
        const secondCard = list?.children[1] as HTMLElement | undefined;
        if (!list || !secondCard) return;

        setActive(Math.max(0, Math.min(count - 1, Math.round(list.scrollLeft / secondCard.offsetLeft))));
    }

    function move(direction: number) {
        const list = track.current;
        const card = list?.children[active + direction] as HTMLElement | undefined;
        if (!list || !card) return;

        list.scrollTo({
            left: card.offsetLeft,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    }

    return <>
        {count > 1 && <div className="template-carousel-controls" role="group" aria-label="Browse templates">
            <span role="status">{active + 1} of {count}</span>
            <button type="button" aria-label="Previous template" aria-controls="pricing" disabled={active === 0} onClick={() => move(-1)}>
                <ChevronLeft size={20} aria-hidden="true"/>
            </button>
            <button type="button" aria-label="Next template" aria-controls="pricing" disabled={active === count - 1} onClick={() => move(1)}>
                <ChevronRight size={20} aria-hidden="true"/>
            </button>
        </div>}
        <div ref={track} onScroll={updatePosition} className={count > 1 ? 'sp-cards royal-gallery template-carousel-track' : 'sp-cards royal-gallery'} id="pricing">
            {children}
        </div>
    </>;
}
