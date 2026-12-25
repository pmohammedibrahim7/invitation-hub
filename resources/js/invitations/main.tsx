import '../protectArtwork';
import '../validation/forms';
import {mountPrivacyControls} from '../privacy/PrivacyControls';
import {mountLegacyFrames} from '../privacy/legacyFrames';
import { createRoot } from 'react-dom/client';
import { InvitationRenderer, type InvitationRenderData } from './templates/renderer';
import './invitation.css';
import '../preview-contact';

const mount = document.getElementById('invitation-renderer');
const payload = document.getElementById('invitation-data');

if (mount && payload) {
    const invitation: { rendererKey: string; data: InvitationRenderData } = JSON.parse(payload.textContent ?? '{}');
    createRoot(mount).render(<InvitationRenderer {...invitation} onReady={() => {
        document.getElementById('invitation-fallback')?.setAttribute('hidden', '');
        const placeholder='Here you can add a hymn or mantra of your choice.';
        const markPlaceholder=(node:Node)=>{const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);const nodes:Node[]=[];if(node.nodeType===Node.TEXT_NODE)nodes.push(node);while(walker.nextNode())nodes.push(walker.currentNode);for(const text of nodes){if(text.textContent?.trim()===placeholder){const parent=text.parentElement;if(parent){parent.setAttribute('data-prayer-placeholder','');parent.setAttribute('lang','en');parent.setAttribute('dir','ltr')}}}};
        markPlaceholder(document.querySelector('.invitation-page')??mount);
        const placeholderObserver=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(markPlaceholder)));
        placeholderObserver.observe(mount,{childList:true,subtree:true});window.addEventListener('pagehide',()=>placeholderObserver.disconnect(),{once:true});
        // Older layouts keep their visual composition while accepting custom event names.
        const aliases:Record<string,string>={'asar nikah':'nikah','nikah':'nikah','nikkah':'nikah','akad nikah':'nikah','the sacred nikah ceremony':'nikah','nikah details':'nikah','walima':'walima','valima':'walima','dawat-e-valima reception':'walima','walima details':'walima','reception':'reception','wedding reception':'reception'};
        for(const section of invitation.data.sections??[]){if(section.show_name===false&&typeof section.payload.title==='string'&&section.payload.title.trim())aliases[section.payload.title.trim().toLowerCase()]=section.type}
        const titles=Object.fromEntries((invitation.data.sections??[]).filter(s=>(s.show_name===false||(typeof s.payload.title==='string'&&s.payload.title.trim()))&&['nikah','walima','reception'].includes(s.type)).map(s=>[s.type,s.show_name===false?'':String(s.payload.title)]));
        const rename=(node:Node)=>{const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);const nodes:Node[]=[];if(node.nodeType===Node.TEXT_NODE)nodes.push(node);while(walker.nextNode())nodes.push(walker.currentNode);for(const text of nodes){if(['SCRIPT','STYLE'].includes(text.parentElement?.tagName??''))continue;const key=aliases[text.textContent?.trim().toLowerCase()??''];if(key&&Object.hasOwn(titles,key)&&text.textContent!==titles[key])text.nodeValue=titles[key]}};
        if(Object.keys(titles).length){rename(mount);const observer=new MutationObserver(records=>records.forEach(r=>r.addedNodes.forEach(rename)));observer.observe(mount,{childList:true,subtree:true});window.addEventListener('pagehide',()=>observer.disconnect(),{once:true})}
    }} />);
}

const timers = Array.from(document.querySelectorAll<HTMLElement>('[data-countdown]')).flatMap(element => {
    const target = Date.parse(element.dataset.countdown ?? '');
    return Number.isFinite(target) ? [{ element, target }] : [];
});
if (timers.length > 0) {
    function tick() {
        const now = Date.now();
        for (const { element, target } of timers) {
            const minutes = Math.max(0, Math.floor((target - now) / 60000));
            const days = Math.floor(minutes / 1440);
            const hours = Math.floor(minutes / 60) % 24;
            element.textContent = now >= target ? 'The wedding day has arrived.' : `${days} days · ${hours} hours · ${minutes % 60} minutes`;
            element.hidden = false;
        }
    }
    tick();
    window.setInterval(tick, 15000);
}

mountPrivacyControls();
mountLegacyFrames();
