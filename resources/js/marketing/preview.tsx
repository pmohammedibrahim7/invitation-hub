import '../validation/forms';
import type { InvitationRenderData } from '../invitations/templates/renderer';
import '../preview-contact';

const trigger = document.querySelector<HTMLButtonElement>('#site-preview-trigger');
const target = document.getElementById('site-template-preview');
const source = document.getElementById('site-preview-data');

if (trigger && target && source) {
    const preview: { rendererKey: string; data: InvitationRenderData } = JSON.parse(source.textContent ?? '{}');
    trigger.hidden = false;
    trigger.addEventListener('click', async () => {
        trigger.disabled = true;
        target.setAttribute('aria-busy', 'true');
        try {
            const [{ createRoot }, { createElement }, { InvitationRenderer }] = await Promise.all([
                import('react-dom/client'), import('react'), import('../invitations/templates/renderer'),
            ]);
            createRoot(target).render(createElement(InvitationRenderer, { ...preview, onReady: () => {
                document.getElementById('site-preview-fallback')?.setAttribute('hidden', '');
                target.setAttribute('aria-busy', 'false');
                trigger.textContent = 'Animated preview shown';
            } }));
        } catch {
            target.textContent = 'The animated preview could not load. Try again.';
            target.setAttribute('aria-busy', 'false');
            trigger.disabled = false;
        }
    });
}
