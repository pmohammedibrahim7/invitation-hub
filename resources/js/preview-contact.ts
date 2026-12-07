import '../css/whatsapp.css';

// Native modal dialogs sit above the document. Keep the contact link inside the
// active dialog so it remains visible and keyboard-accessible during the intro.
const contacts = Array.from(document.querySelectorAll<HTMLElement>('#site-whatsapp,.instagram-float'));
const contact = contacts[0];
if (contact) {
    const placeContact = () => {
        const modals = Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).filter(dialog => dialog.matches(':modal'));
        const target = modals.at(-1) ?? document.body;
        for(const link of contacts)if(link.parentElement!==target)target.append(link);
    };
    const observer = new MutationObserver(placeContact);
    observer.observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['open']});
    placeContact();
    window.addEventListener('pagehide', () => observer.disconnect(), {once:true});
    window.addEventListener('pageshow', () => { observer.observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['open']}); placeContact(); });
}
