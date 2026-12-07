import {useEffect, type RefObject} from 'react';
import './invitation-motion.css';

/** Shared, once-per-visit reveals. Template-owned envelope animations stay local. */
export function useInvitationMotion(root: RefObject<HTMLElement | null>, enabled: boolean, content: unknown) {
    useEffect(() => {
        if (!enabled || !root.current || !('IntersectionObserver' in window)) return;
        const scope = root.current.closest('.invitation-page') ?? root.current;
        const preference = matchMedia('(prefers-reduced-motion: reduce)');
        const ownedReveal = '[data-aos],.rv,.reveal,.reveal-up,.reveal-left,.reveal-right,.reveal-zoom,.kin';
        const heroes = '.pl-hero,.hw-hero,.cx-hero,.av-hero,.jv-hero,.sb-hero,.ed-hero,.at-hero';
        const nodes = new Set<HTMLElement>();
        const animations = new Set<Animation>();
        let observer: IntersectionObserver | undefined;
        let photos: HTMLImageElement[] = [];
        let frame = 0;
        let setupFrame = 0;

        const show = (node: HTMLElement) => {
            node.removeAttribute('data-invitation-reveal');
            observer?.unobserve(node);
        };
        const reset = () => {
            observer?.disconnect();
            animations.forEach(animation => animation.cancel());
            animations.clear();
            nodes.forEach(show);
            nodes.clear();
            photos.forEach(photo => {
                photo.removeAttribute('data-invitation-depth');
                photo.style.removeProperty('--invitation-photo-position');
            });
            photos = [];
            cancelAnimationFrame(frame);
            frame = 0;
        };
        const updateDepth = () => {
            frame = 0;
            if (preference.matches) return;
            for (const photo of photos) {
                const rect = photo.getBoundingClientRect();
                if (!rect.height || rect.bottom <= 0 || rect.top >= innerHeight) continue;
                const progress = Math.max(0, Math.min(1, (innerHeight - rect.top) / (innerHeight + rect.height)));
                photo.style.setProperty('--invitation-photo-position', `${38 + progress * 24}%`);
            }
        };
        const scheduleDepth = () => {
            if (photos.length && !frame && !preference.matches) frame = requestAnimationFrame(updateDepth);
        };
        const configure = () => {
            reset();
            if (preference.matches) return;
            observer = new IntersectionObserver(entries => {
                const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top-b.boundingClientRect.top);
                visible.forEach((entry,index) => {
                    const node = entry.target as HTMLElement;
                    if (node.dataset.invitationReveal !== 'waiting') return;
                    show(node);
                    // Individual translate preserves the layout's own rotation/scale.
                    const animation = node.animate([{opacity:0,translate:'0 20px'},{opacity:1,translate:'0 0'}], {
                        duration:650, delay:Math.min(index,3)*85, easing:'cubic-bezier(.2,.65,.3,1)', fill:'backwards',
                    });
                    animations.add(animation);
                    animation.onfinish = () => { animations.delete(animation); animation.cancel(); };
                });
            }, {threshold:.04, rootMargin:'0px 0px -4% 0px'});

            const candidates = Array.from(scope.querySelectorAll<HTMLElement>('section,footer,.fv-event-card,[data-section-type]'));
            for (const section of candidates) {
                if (!section.getClientRects().length || section.closest('dialog,nav,[hidden],.cover-page,#cover-page,#welcome') || section.matches(heroes) || section.querySelector(heroes)) continue;
                if (section.matches(ownedReveal) || section.querySelector(ownedReveal) || section.querySelector('section')) continue;
                const cards = section.querySelectorAll<HTMLElement>(':scope > article,:scope > div > article');
                const targets = cards.length > 1
                    ? [...section.querySelectorAll<HTMLElement>(':scope > h2,:scope > header'), ...cards]
                    : [section];
                targets.forEach(node => {
                    if (node.getBoundingClientRect().top < innerHeight * .9) return;
                    nodes.add(node);
                    node.dataset.invitationReveal = 'waiting';
                    observer!.observe(node);
                });
            }
            // Crop-only photo depth: no enlarged frames, moving text or exposed edges.
            photos = Array.from(scope.querySelectorAll<HTMLImageElement>('.ed-gallery img,.sb-gallery img,.sb-portrait>img,.pl-gallery img,.cx-gallery img,.hw-gallery img,.jv-gallery img,.av-gallery img,.pl-story>img,.cx-story img,.hw-story img'))
                .filter(photo => getComputedStyle(photo).objectFit === 'cover');
            photos.forEach(photo => photo.setAttribute('data-invitation-depth',''));
            updateDepth();
        };
        const focus = (event: Event) => {
            const node = (event.target as Element).closest<HTMLElement>('[data-invitation-reveal]');
            if (node) show(node);
        };
        // Let the template finish hiding progressive fallback sections first.
        setupFrame = requestAnimationFrame(configure);
        preference.addEventListener('change',configure);
        scope.addEventListener('focusin',focus);
        window.addEventListener('scroll',scheduleDepth,{passive:true});
        window.addEventListener('resize',scheduleDepth);
        return () => {
            cancelAnimationFrame(setupFrame);
            reset();
            preference.removeEventListener('change',configure);
            scope.removeEventListener('focusin',focus);
            window.removeEventListener('scroll',scheduleDepth);
            window.removeEventListener('resize',scheduleDepth);
        };
    }, [root,enabled,content]);
}
