import {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import {ChevronLeft, ChevronRight} from 'lucide-react';

export default function TemplateCarousel({count, children}: {count: number; children: ReactNode}) {
    const track = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState({first: 0, last: 0, atEnd: count <= 1});

    const updatePosition = useCallback(() => {
        const list = track.current;
        const firstCard = list?.children[0] as HTMLElement | undefined;
        const secondCard = list?.children[1] as HTMLElement | undefined;
        if (!list || !firstCard || !secondCard || secondCard.offsetLeft <= 0) return;

        const step = secondCard.offsetLeft;
        const first = Math.max(0, Math.min(count - 1, Math.round(list.scrollLeft / step)));
        const visible = Math.max(1, 1 + Math.floor((list.clientWidth - firstCard.offsetWidth + 2) / step));
        const last = Math.min(count - 1, first + visible - 1);
        const atEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
        setPosition(current => current.first === first && current.last === last && current.atEnd === atEnd
            ? current
            : {first, last, atEnd});
    }, [count]);

    useEffect(() => {
        const list = track.current;
        if (!list) return;
        updatePosition();
        const observer = new ResizeObserver(updatePosition);
        observer.observe(list);
        return () => observer.disconnect();
    }, [updatePosition]);

    function move(direction: number) {
        const list = track.current;
        const card = list?.children[position.first + direction] as HTMLElement | undefined;
        if (!list || !card) return;

        list.scrollTo({
            left: card.offsetLeft,
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    }

    return <>
        {count > 1 && <div className="template-carousel-controls" role="group" aria-label="Browse templates">
            <span role="status">{position.first === position.last ? position.first + 1 : `${position.first + 1}–${position.last + 1}`} of {count}</span>
            <button type="button" aria-label="Previous template" aria-controls="pricing" disabled={position.first === 0} onClick={() => move(-1)}>
                <ChevronLeft size={20} aria-hidden="true"/>
            </button>
            <button type="button" aria-label="Next template" aria-controls="pricing" disabled={position.atEnd} onClick={() => move(1)}>
                <ChevronRight size={20} aria-hidden="true"/>
            </button>
        </div>}
        <div ref={track} onScroll={updatePosition} className={count > 1 ? 'sp-cards royal-gallery template-carousel-track' : 'sp-cards royal-gallery'} id="pricing">
            {children}
        </div>
    </>;
}
