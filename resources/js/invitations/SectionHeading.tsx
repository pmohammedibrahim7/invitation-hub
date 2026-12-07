import type {InvitationRenderData} from './templates/renderer';

type Section = NonNullable<InvitationRenderData['sections']>[number];

export function sectionTitle(section: Section): string {
    if (section.show_name === false) return '';
    if (Object.hasOwn(section.payload, 'title')) {
        return typeof section.payload.title === 'string' ? section.payload.title.trim() : '';
    }
    return section.type === 'custom' ? '' : section.label;
}

export function SectionHeading({section, className}: {section?: Section; className?: string}) {
    const title = section ? sectionTitle(section) : '';
    return title ? <h2 className={className}>{title}</h2> : null;
}

// Static legacy layouts bind their prayer copy into deployment-owned HTML.
// Add the same optional heading next to that copy within their own root.
export function mountPrayerHeadings(root: HTMLElement, sections: Section[] = []) {
    const inserted: HTMLElement[] = [];
    for (const section of sections.filter(s => ['bismillah','dua_1','dua_2'].includes(s.type))) {
        const title = sectionTitle(section);
        if (!title) continue;
        const content = String(section.payload.arabic || section.payload.meaning || '').trim();
        if (!content) continue;
        const target = Array.from(root.querySelectorAll<HTMLElement>('p,blockquote,span,div'))
            .find(el => el.textContent?.trim() === content && !Array.from(el.children).some(child => child.textContent?.trim() === content));
        if (!target) continue;
        const heading = document.createElement('h2');
        heading.textContent = title;
        heading.style.cssText = 'font:inherit;font-size:1.4em;text-align:center;margin:1em 0;white-space:pre-line';
        // A span may live inside a paragraph; headings belong outside it.
        const anchor = target.closest('p,blockquote') ?? target;
        anchor.before(heading);
        inserted.push(heading);
    }
    return () => inserted.forEach(el => el.remove());
}
