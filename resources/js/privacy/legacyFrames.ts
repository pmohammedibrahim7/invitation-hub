import {subscribe,getPreferences,openPreferences} from './preferences';

export function mountLegacyFrames(){
 const controls=new WeakMap<HTMLIFrameElement,HTMLElement>();
 const update=()=>document.querySelectorAll<HTMLIFrameElement>('iframe[data-external-src]').forEach(frame=>{
  let placeholder=controls.get(frame);
  if(!placeholder){placeholder=document.createElement('div');placeholder.className='privacy-frame';const label=document.createElement('p');label.textContent=frame.title||'External map';const button=document.createElement('button');button.type='button';button.textContent='Choose external content settings';button.addEventListener('click',openPreferences);placeholder.append(label,button);frame.before(placeholder);controls.set(frame,placeholder)}
  const allowed=getPreferences().external_content;
  frame.hidden=!allowed;frame.style.setProperty('display',allowed?'block':'none','important');placeholder.hidden=allowed;
  placeholder.style.setProperty('display',allowed?'none':'flex','important');
  const src=frame.dataset.externalSrc??'';
  if(allowed&&src.startsWith('https://')){if(frame.getAttribute('src')!==src)frame.src=src}else frame.removeAttribute('src');
 });
 const observer=new MutationObserver(update);observer.observe(document.body,{childList:true,subtree:true});subscribe(update);update();
 window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
}
