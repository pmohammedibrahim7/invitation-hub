import {useEffect, type RefObject} from 'react';
import './palace-parallax.css';

/** Pin the palace photograph to the viewport while its hero scrolls past. */
export function usePalaceParallax(hero: RefObject<HTMLElement | null>, enabled: boolean) {
    useEffect(() => {
        const element = hero.current;
        if (!enabled || !element) return;
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
        const configure = () => {
            element.toggleAttribute('data-parallax-active', !reducedMotion.matches);
        };

        configure();
        reducedMotion.addEventListener('change', configure);
        return () => {
            reducedMotion.removeEventListener('change', configure);
            element.removeAttribute('data-parallax-active');
        };
    }, [hero, enabled]);
}
