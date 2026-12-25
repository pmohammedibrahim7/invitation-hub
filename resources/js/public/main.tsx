import '../protectArtwork';
import PublicPagination from './PublicPagination';
import TemplateCarousel from './TemplateCarousel';
import TemplatePrice from '../TemplatePrice';
import '../validation/forms';
import {mountPrivacyControls,PrivacyRequest} from '../privacy/PrivacyControls';
import {trackPublicPage,trackPublicAction,openPreferences} from '../privacy/preferences';
import {mountLegacyFrames} from '../privacy/legacyFrames';
import {SectionHeading} from '../invitations/SectionHeading';
import {createRoot} from 'react-dom/client';

import {createPortal} from 'react-dom';

import {lazy,Suspense,useCallback,useEffect,useRef,useState,type FormEvent,type CSSProperties} from 'react';

import {Heart,Play,Check,Flower2,ChevronDown,Music,MapPin,Image,Link2,Search,Star,Quote} from 'lucide-react';

import {write,errorMessage} from '../admin/api';

import {InvitationRenderer as Renderer,type InvitationRenderData} from '../invitations/templates/renderer';

import {finishInitialInvitationLoad} from '../invitations/ready';

import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource/great-vibes/latin-400.css';
import './pearl.css';
import {PublicBrand,RoyalHeader,RoyalHero,OccasionShowcase,Timeline,QuickPreview} from './RoyalShowcase';
import defaults from './site-design.json';

const PublicCards=lazy(()=>import('../cards/PublicCards'));
import type {Design as CardDesign} from '../cards/types';
export type Card={id:number;name:string;slug:string;category:string;categorySlug:string;image:string|null;price:string;listPrice:string|null;orderUrl:string|null;showcaseUrl:string|null};

export type Category={children?:Category[];id:number;name:string;slug:string;count:number;image:string|null};

type Testimonial={id:number;name:string;subtitle:string|null;quote:string;stars:number};
export type Page={heroTemplate?:Card|null;availableOccasions:Pick<Category,'slug'|'name'>[];siteDesign?:typeof defaults;lightLogo?:string;cardsEnabled:boolean;cardDesigns:CardDesign[];cardDesign:CardDesign|null;cardFormats:{key:string;name:string}[];cardReligions:{slug:string;name:string}[];selectedCard:{id:number;name:string}|null;keywords?:string;locale?:string;googleVerification?:string;bingVerification?:string;business:{business_name:string;business_place:string;business_phone:string;business_email:string;privacy_email:string};testimonials?:Testimonial[];sitemapLinks?:Array<{title:string;links:Array<{name:string;url:string}>}>;page:string;brand:string;title:string;description:string;canonical:string;noindex:boolean;image?:string|null;schema?:object;whatsapp:string|null;instagram:string|null;categories:Category[];templates:Card[];pagination:{page:number;last:number;total:number}|null;category:string|null;template:Card|null;selected:{id:number;name:string}|null;copy:string|null;preview:{rendererKey:string;data:InvitationRenderData}|null};

const allowed=(path:string)=>/^\/(?:$|templates(?:\/[a-z0-9-]+(?:\/demo)?)?$|cards(?:\/[a-z0-9-]+)?$|categories(?:\/[a-z0-9-]+)?$|about$|contact$|privacy-policy$|terms-and-conditions$|sitemap$)/.test(path);

function WhatsApp(){return <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16 .8A15.1 15.1 0 0 0 2.9 23.4L.8 31.2l8-2.1A15.2 15.2 0 1 0 16 .8Zm0 27.7c-2.3 0-4.5-.6-6.4-1.8l-.5-.3-4.8 1.3 1.3-4.7-.3-.5A12.5 12.5 0 1 1 16 28.5Zm6.9-9.4c-.4-.2-2.2-1.1-2.5-1.2-.4-.1-.6-.2-.9.2l-1.1 1.4c-.2.3-.4.3-.8.1-2.2-1.1-3.7-2-5.2-4.5-.4-.7.4-.7 1.1-2 .1-.2.1-.5 0-.7l-1.1-2.7c-.3-.7-.6-.6-.9-.6h-.7c-.3 0-.7.1-1 .5s-1.3 1.3-1.3 3.1 1.3 3.5 1.5 3.8c.2.2 2.6 4 6.3 5.6 2.3 1 3.2 1.1 4.3.9.7-.1 2.2-.9 2.5-1.8.3-.9.3-1.6.2-1.8-.1-.2-.3-.3-.7-.5Z"/></svg>}

function Instagram({size=24}:{size?:number}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>}

function ContactFloat({url,instagram}:{url:string|null;instagram:string|null}){

 const [target,setTarget]=useState<HTMLElement>(document.body);

 useEffect(()=>{const move=()=>{const dialogs=Array.from(document.querySelectorAll<HTMLDialogElement>('dialog[open]')).filter(d=>d.matches(':modal'));setTarget(dialogs.at(-1)??document.body)};const observer=new MutationObserver(move);observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});move();return()=>observer.disconnect()},[]);

 return url||instagram?createPortal(<>{instagram&&<a onClick={()=>void trackPublicAction('contact_click')} className="studio-instagram" href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Open our Instagram (opens in a new tab)"><Instagram/></a>}{url&&<a onClick={()=>void trackPublicAction('contact_click')} className="studio-whatsapp" href={url} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp (opens in a new tab)"><WhatsApp/></a>}</>,target):null;

}

function TemplateCard({card,d,index=0,preview}:{card:Card;d:typeof defaults;index?:number;preview:(card:Card)=>void}) {
 return <article className="sp-card" data-reveal style={{'--card-delay':`${Math.min(index % 3,2)*75}ms`} as CSSProperties}>
  <button type="button" className="sp-card-art" onClick={()=>preview(card)} aria-label={`Preview ${card.name}`}>
   
   {card.image?<img src={card.image} alt={`${card.name} invitation preview`} loading="lazy"/>:<div className="sp-placeholder"><Flower2/><span>{card.name}</span></div>}
   <span className="sp-preview"><span className="sp-preview-play"><Play size={14} fill="currentColor"/></span> Quick preview</span>
  </button>
  <div className="atelier-card-category">{card.category}</div><div className="sp-card-info"><a href={'/templates/'+card.slug}><h3>{card.name}</h3></a><TemplatePrice price={card.price} listPrice={card.listPrice}/></div>
  <div className="sp-card-actions"><button type="button" aria-haspopup="dialog" aria-label={'Preview template '+card.name} onClick={()=>preview(card)}>Preview template</button>{card.orderUrl?<a onClick={()=>void trackPublicAction('whatsapp_order',card.id)} href={card.orderUrl} target="_blank" rel="noopener noreferrer"><WhatsApp/> {d.detail_order}</a>:<a onClick={()=>void trackPublicAction('contact_click',card.id)} href={'/contact?template='+card.slug}><Heart size={14}/> Ask about this design</a>}</div>
 </article>;
}
function Categories({items,active}:{items:Category[];active?:string}){return <nav className="sp-filters" aria-label="Wedding collections"><a href="/templates" aria-current={!active?'page':undefined}>All designs</a>{items.map(item=><a key={item.id} href={'/categories/'+item.slug} aria-current={active===item.name?'page':undefined}>{item.name} <span>{item.count}</span></a>)}</nav>}

function Inquiry({selected,selectedCard,d}:{selected:Page['selected'];selectedCard:Page['selectedCard'];d:typeof defaults}){

 const [step,setStep]=useState(1);
 const [flow]=useState(()=>crypto.randomUUID());
 const [date,setDate]=useState('');
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const pending=useRef(false);
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{if(step>1)heading.current?.focus({preventScroll:true})},[step]);

 async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(pending.current)return;
    const fields=Object.fromEntries(new FormData(event.currentTarget));
    const base='/api/v1/inquiries/'+flow;
    pending.current=true;
    setBusy(true);
    setError('');
    try{
        if(step===1){
            const design=selectedCard?{card_design_id:selectedCard.id,interested_template:'Card: '+selectedCard.name}
                :selected?{template_id:selected.id,interested_template:selected.name}:{};
            await write(base+'/contact','POST',{...fields,...design});
            void trackPublicAction('inquiry_sent',selected?.id);
        }else if(step===2 && date){
            await write(base+'/details','PATCH',{wedding_date:date});
        }else if(step===3 && Object.values(fields).some(value=>String(value).trim())){
            await write(base+'/details','PATCH',fields);
        }
        setStep(step+1);
    }catch(e){setError(errorMessage(e))}
    finally{pending.current=false;setBusy(false)}
 }

 if(step===4)return <div className="sp-thankyou" role="status"><Check/><h2 ref={heading} tabIndex={-1}>{d.contact_success_title}</h2><p>We’ve received your enquiry and will contact you on the number you shared.</p><a href="/templates" className="sp-button">Keep exploring</a></div>;
 return <form noValidate className="sp-inquiry" onSubmit={submit}>
    <fieldset disabled={busy}>
        <small>Step {step} of 3</small>
        <h2 ref={heading} tabIndex={-1}>{step===1?d.contact_form_title:step===2?'When is your event?':'Anything else we should know?'}</h2>
        {(selectedCard||selected)&&<p className="sp-selected">Your chosen design <strong>{(selectedCard||selected)?.name}</strong></p>}
        {step===1&&<>
            <label>Your name<input name="name" autoComplete="name" maxLength={160} data-required="true"/></label>
            <label>Mobile number<input name="mobile" type="tel" autoComplete="tel" maxLength={24} data-required="true" data-rule="callback-phone" placeholder="Include country code"/></label>
            <label className="privacy-form-consent"><input type="checkbox" name="privacy_consent" value="1" data-required="true"/> I agree that the studio may save my enquiry and contact me about my invitation. <a href="/privacy-policy">Privacy notice</a></label>
            <small>Under 18? Ask a parent or guardian to enquire using their own details.</small>
        </>}
        {step===2&&<>
            <p>Your callback request is saved. If you have a date, add it here.</p>
            <label>{d.contact_date_label}<input name="wedding_date" type="date" value={date} max="9999-12-31" onChange={event=>setDate(event.target.value)}/></label>
        </>}
        {step===3&&<>
            <p>Your callback is already requested. You can finish here or share more details.</p>
            <label>{d.contact_message_label}<textarea name="message" maxLength={4000} rows={3} placeholder="A venue, style or question…"/></label>
            <details><summary>More contact and design details</summary>
                <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254}/></label>
                <label>WhatsApp number<input name="whatsapp" type="tel" maxLength={24} placeholder="If different from mobile"/></label>
                {!selected&&!selectedCard&&<label>Preferred design<input name="interested_template" maxLength={160}/></label>}
            </details>
        </>}
        {error&&<p role="alert" className="sp-error">{error}</p>}
        <button className="sp-button" type="submit">{busy?'Saving…':step===1?'Next':step===2?(date?'Next':'Skip date'):'Submit enquiry'}</button>
    </fieldset>
 </form>;
}

function NativeCountdown({date}:{date?:string}){

 const [now,setNow]=useState(Date.now());useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),15000);return()=>clearInterval(timer)},[]);

 const target=Date.parse(date??'');if(!Number.isFinite(target))return null;const minutes=Math.max(0,Math.floor((target-now)/60000));return <p role="timer">{now>=target?'The wedding day has arrived.':`${Math.floor(minutes/1440)} days · ${Math.floor(minutes/60)%24} hours · ${minutes%60} minutes`}</p>;

}

function NativeSections({data}:{data:InvitationRenderData}){return <>{data.sections?.map(section=>{const p=section.payload;const value=(key:string)=>typeof p[key]==='string'?String(p[key]):'';return <section className="invitation-card" data-section-type={section.type} key={section.id}><SectionHeading section={section}/>{['bismillah','dua_1','dua_2'].includes(section.type)?<>{value('arabic')&&<p className="invitation-arabic" lang="ar" dir="rtl">{value('arabic')}</p>}{value('meaning')&&<p>{value('meaning')}</p>}</>:['event','nikah','walima','reception'].includes(section.type)?<><p>{value('date')} {value('time')} {data.timezone}</p><p>{value('venue')}</p><p>{value('address')}</p></>:section.type==='countdown'?<><p>{data.weddingDate}</p><NativeCountdown date={data.countdownAt}/></>:section.type==='scripture'?<><p>{value('verse')}</p><p>{value('reference')}</p></>:<>{['invocation','intro','content','message','groom_family','bride_family'].map(key=>value(key)&&<p key={key}>{value(key)}</p>)}{Array.isArray(p.names)&&<ul>{p.names.map((name,i)=><li key={i}>{name}</li>)}</ul>}</>}</section>})}</>}

function Demo({page}:{page:Page}){const d=page.siteDesign??defaults;const [ready,setReady]=useState(false);const handleReady=useCallback(()=>setReady(true),[]);useEffect(()=>{const root=document.querySelector('.sp-demo');if(!root)return;const mark=()=>{const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const node=walker.currentNode;if(node.textContent?.trim()==='Here you can add a hymn or mantra of your choice.'){const parent=node.parentElement;if(parent){parent.setAttribute('data-prayer-placeholder','');parent.setAttribute('lang','en');parent.setAttribute('dir','ltr')}}}};mark();const observer=new MutationObserver(mark);observer.observe(root,{subtree:true,childList:true});return()=>observer.disconnect()},[]);useEffect(()=>{if(page.preview)document.body.dataset.invitationTemplate=page.preview.rendererKey;return()=>{delete document.body.dataset.invitationTemplate}},[page.preview]);return <div className="sp-demo"><aside className="sp-demo-bar"><a href={'/templates/'+page.template?.slug}> Back to collection</a><span>{page.template?.name} {page.template&&<TemplatePrice price={page.template.price} listPrice={page.template.listPrice}/>}</span>{page.template?.orderUrl?<a onClick={()=>void trackPublicAction('whatsapp_order',page.template?.id)} href={page.template.orderUrl} target="_blank" rel="noopener noreferrer"><WhatsApp/> {d.detail_order}</a>:<a href={'/contact?template='+page.template?.slug}>Make this yours </a>}</aside><>{!ready&&<div className="sp-demo-loading" role="status">Opening your invitation...</div>}<main className="invitation-page" data-preview-loading={ready?undefined:"true"} aria-busy={!ready}>{page.preview&&<Suspense fallback={<div className="sp-demo-loading" role="status">Opening your invitation…</div>}><Renderer rendererKey={page.preview.rendererKey} data={page.preview.data} onReady={handleReady}/><NativeSections data={page.preview.data}/></Suspense>}</main></></div>}

function Studio(){

 const initial=useRef<Page>(JSON.parse(document.getElementById('public-page-data')!.textContent!));const [page,setPage]=useState(initial.current),[busy,setBusy]=useState(false),[error,setError]=useState(''),[preview,setPreview]=useState<Card|null>(null),[search,setSearch]=useState('');const pending=useRef<AbortController|null>(null);const main=useRef<HTMLElement>(null);
 const openPreview = (card: Card) => {
    void trackPublicAction('template_preview', card.id);
    setPreview(card);
 };


 useEffect(()=>{document.getElementById('public-fallback')?.remove();if(initial.current.page!=='demo')finishInitialInvitationLoad();async function navigate(url:URL,pop=false){pending.current?.abort();const controller=new AbortController();pending.current=controller;setBusy(true);setError('');try{const response=await fetch(url.pathname+url.search,{headers:{'X-Public-Spa':'1',Accept:'application/json'},credentials:'same-origin',signal:controller.signal});if(!response.ok)throw new Error(response.status===404?'That page could not be found.':'The page could not load. Please try again.');const next:Page=await response.json();const destination=response.redirected?new URL(response.url):url;const target=destination.pathname+destination.search+destination.hash;if(!pop)history.pushState({},'',target);else if(response.redirected)history.replaceState({},'',target);setPage(next);setPreview(null);setSearch('');window.scrollTo({top:0,behavior:'instant'});requestAnimationFrame(()=>{main.current?.focus({preventScroll:true});if(destination.hash)document.getElementById(destination.hash.slice(1))?.scrollIntoView()})}catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setError(errorMessage(e))}finally{if(pending.current===controller)setBusy(false)}}

 const click=(event:MouseEvent)=>{if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;const anchor=(event.target as Element).closest<HTMLAnchorElement>('a[href]');if(!anchor||anchor.target||anchor.hasAttribute('download')||!anchor.closest('#public-app'))return;const url=new URL(anchor.href);if(url.origin!==location.origin||!allowed(url.pathname))return;if(url.pathname===location.pathname&&url.search===location.search&&url.hash)return;event.preventDefault();void navigate(url)};const pop=()=>void navigate(new URL(location.href),true);document.addEventListener('click',click);window.addEventListener('popstate',pop);return()=>{pending.current?.abort();document.removeEventListener('click',click);window.removeEventListener('popstate',pop)}},[]);

 useEffect(() => {
    let request: AbortController | undefined;
    async function refresh() {
        if (document.hidden) return;
        request?.abort();
        const controller = new AbortController();
        request = controller;
        try {
            const response = await fetch('/api/v1/site-features', {credentials:'same-origin', cache:'no-store', signal:controller.signal});
            if (!response.ok) return;
            const {cardsEnabled} = await response.json();
            if (controller.signal.aborted || typeof cardsEnabled !== 'boolean') return;
            const url = new URL(location.href);
            if (!cardsEnabled && (/^\/cards(?:\/|$)/.test(url.pathname) || (url.pathname === '/contact' && url.searchParams.has('card')))) {
                location.replace('/templates');
                return;
            }
            setPage(current => current.cardsEnabled === cardsEnabled ? current : {...current, cardsEnabled, selectedCard:cardsEnabled ? current.selectedCard : null});
        } catch {
            // Keep the server-rendered state until the next successful refresh.
        }
    }
    function storageChanged(event: StorageEvent) {
        if (event.key === 'studio-card-availability') void refresh();
    }
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener('storage', storageChanged);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
        request?.abort();
        clearInterval(timer);
        window.removeEventListener('storage', storageChanged);
        window.removeEventListener('pageshow', refresh);
        document.removeEventListener('visibilitychange', refresh);
        window.removeEventListener('focus', refresh);
    };
 },[]);
 useEffect(()=>{trackPublicPage(page.page,page.canonical+window.location.search,page.template?.id)},[page]);
 useEffect(()=>{document.title=page.title;const meta=(selector:string,attribute:string,value:string)=>{let node=document.head.querySelector<HTMLMetaElement>(selector);if(!node){node=document.createElement('meta');node.setAttribute(attribute,selector.includes('property')?selector.split('"')[1]:selector.split('"')[1]);document.head.append(node)}node.content=value};meta('meta[name="description"]','name',page.description);meta('meta[property="og:title"]','property',page.title);meta('meta[property="og:description"]','property',page.description);meta('meta[property="og:url"]','property',page.canonical);meta('meta[name="twitter:card"]','name',page.image?'summary_large_image':'summary');meta('meta[property="og:type"]','property','website');meta('meta[property="og:locale"]','property',page.locale??'en_IN');meta('meta[name="keywords"]','name',page.keywords??'');meta('meta[name="google-site-verification"]','name',page.googleVerification??'');meta('meta[name="msvalidate.01"]','name',page.bingVerification??'');meta('meta[property="og:site_name"]','property',page.brand);meta('meta[name="twitter:title"]','name',page.title);meta('meta[name="twitter:description"]','name',page.description);if(page.image){meta('meta[property="og:image"]','property',page.image);meta('meta[property="og:image:alt"]','property',page.brand+' digital wedding invitations');meta('meta[name="twitter:image"]','name',page.image)}else{document.querySelector('meta[property="og:image"]')?.remove();document.querySelector('meta[name="twitter:image"]')?.remove()}let canonical=document.querySelector<HTMLLinkElement>('link[rel="canonical"]');if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical)}canonical.href=page.canonical;document.querySelector('meta[name="robots"]')?.remove();{const robots=document.createElement('meta');robots.name='robots';robots.content=page.noindex?'noindex':'index, follow, max-image-preview:large';document.head.append(robots)}let schema=document.querySelector<HTMLScriptElement>('script[type="application/ld+json"]');if(!schema){schema=document.createElement('script');schema.type='application/ld+json';document.head.append(schema)}schema.textContent=JSON.stringify(page.schema??{'@context':'https://schema.org','@type':'WebPage',name:page.title,url:page.canonical});},[page]);

 useEffect(()=>{
  if(page.siteDesign?.theme_motion===false||page.page==='demo'||matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
  const nodes=Array.from(main.current?.querySelectorAll<HTMLElement>('[data-reveal]')??[]);
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('sp-in-view');observer.unobserve(entry.target)}}),{threshold:.08});
  nodes.forEach(node=>{node.classList.add('sp-reveal-ready');observer.observe(node)});
  return()=>{observer.disconnect();nodes.forEach(node=>node.classList.remove('sp-reveal-ready','sp-in-view'))};
 },[page]);
 const d=page.siteDesign??defaults;
 const cards=page.templates.filter(card=>(card.name+' '+card.category).toLowerCase().includes(search.toLowerCase()));
 const isHome=page.page==='home';
 const CollectionHeading=isHome?'h2':'h1';
 const templateCards=cards.map((card,index)=><TemplateCard key={card.id} card={card} d={d} index={index}
     preview={openPreview}/>);

 if(page.page==='demo'&&window.self!==window.top&&new URLSearchParams(location.search).get('embedded')==='1')return <div className="royal-embedded"><Demo page={page}/></div>;
 if(page.page==='demo')return <><Demo key={page.preview?.rendererKey} page={page}/><ContactFloat url={page.whatsapp} instagram={page.instagram}/>{busy&&<div className="sp-progress" role="status" aria-label="Loading page"/>}{error&&<div className="sp-route-error" role="alert">{error}<button onClick={()=>setError('')}>Dismiss</button></div>}</>;

 return <div className="studio-app sp-editorial-site royal-site" data-motion={d.theme_motion} style={{'--sp-paper':d.theme_paper,'--sp-ink':d.theme_ink,'--sp-wine':d.theme_accent} as CSSProperties}>{busy&&<div className="sp-progress" role="status" aria-label="Loading page"/>}<RoyalHeader key={`header-${page.canonical}`} page={page} d={d}/>{preview&&<QuickPreview card={preview} onClose={()=>setPreview(null)}/>}{error&&<div className="sp-route-error" role="alert">{error}<button onClick={()=>setError('')}>Dismiss</button></div>}

 <main ref={main} tabIndex={-1} className="sp-main" key={page.canonical}>

 {isHome&&<RoyalHero d={d} page={page} onPreview={openPreview}/>}
 {(isHome||page.page==='categories')&&(d.occasions_show||!isHome)&&<OccasionShowcase key={location.search} d={d} items={page.categories}/>}


 {(['templates','category'].includes(page.page)||(isHome&&d.collection_show))&&<section className={isHome?'sp-section sp-collection':'sp-section sp-collection sp-catalog'} id="sample-invites">
     <div className="sp-section-heading">
         <div>{isHome&&<span className="sp-eyebrow">{d.collection_label}</span>}<CollectionHeading>{isHome?d.collection_title:page.category??d.collection_page_title}</CollectionHeading></div>
         <div><p>{d.collection_description}</p>{isHome?<a className="sp-text-link" href="/templates">{d.collection_button}</a>
             :<label className="sp-search"><Search size={16}/><input type="search" aria-label="Search this page of designs" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a design on this page"/></label>}</div>
     </div>
     {!isHome&&<Categories items={page.categories} active={page.category??undefined}/>}
     {isHome?<TemplateCarousel count={cards.length}>{templateCards}</TemplateCarousel>
         :<div className="sp-cards royal-gallery template-catalog-grid" id="pricing">{templateCards}</div>}
     {!cards.length&&<div className="sp-empty"><Flower2/><h3>{search?'No designs match your search.':d.collection_empty_title}</h3><p>{search?'Try another name or browse a wedding tradition.':d.collection_empty_copy}</p><a href="/contact">Talk to the studio</a></div>}
     {page.pagination&&page.pagination.last>1&&<PublicPagination current={page.pagination.page} last={page.pagination.last} total={page.pagination.total}/>}
 </section>}

 {isHome&&d.process_show&&<Timeline d={d}/>}
 {isHome&&d.features_show&&<section className="sp-features" data-reveal>
    <div><h2>{d.features_title}</h2><p>{d.features_description}</p><a href="/templates" className="sp-text-link">{d.features_button}</a></div>
    <div className="sp-feature-list">{[Image,Music,MapPin,Link2].map((Icon,i)=>{const n=(i+1) as 1|2|3|4;return <article key={n}><Icon size={21}/><div><h3>{d[`features_item${n}`]}</h3><p>{d[`features_copy${n}`]}</p></div></article>})}</div>
 </section>}
 {isHome&&d.faq_show&&<section className="sp-section sp-faq"><div><h2>{d.faq_title}</h2></div><div>
    {([1,2,3,4] as const).filter(n=>d[`faq_question${n}`]).map(n=><details key={n}><summary>{d[`faq_question${n}`]}<ChevronDown size={17}/></summary><p>{d[`faq_answer${n}`]}</p></details>)}
 </div></section>}

 {isHome&&d.reviews_show&&Boolean(page.testimonials?.length)&&<section className="sp-section sp-testimonials" aria-labelledby="couple-stories"><div className="sp-section-heading"><div><h2 id="couple-stories">{d.reviews_title}</h2></div></div><div className="sp-review-grid">{page.testimonials!.map(review=><article key={review.id} data-reveal><Quote className="sp-review-quote" size={32} strokeWidth={1}/><div className="sp-review-stars" aria-label={review.stars+' out of 5 stars'}>{[1,2,3,4,5].map(n=><Star key={n} size={15} fill={n<=review.stars?'currentColor':'none'} aria-hidden="true"/>)}</div><blockquote>{review.quote}</blockquote><div className="sp-review-person"><span aria-hidden="true">{review.name.trim()[0]}</span><div><strong>{review.name}</strong>{review.subtitle&&<p>{review.subtitle}</p>}</div></div></article>)}</div></section>}
 {page.page==='directory'&&<section className="sp-section sp-sitemap"><h1>{d.sitemap_title}</h1><div>{page.sitemapLinks?.map(group=><section key={group.title}><h2>{group.title}</h2><ul>{group.links.map(link=><li key={link.url}><a href={link.url}>{link.name}</a></li>)}</ul></section>)}</div><a href="/sitemap.xml" className="sp-text-link">XML sitemap</a></section>}

 {page.cardsEnabled&&['cards','card'].includes(page.page)&&<Suspense fallback={<p role="status">Opening card collection…</p>}><PublicCards designs={page.cardDesigns??[]} design={page.cardDesign} formats={page.cardFormats??[]} religions={page.cardReligions??[]}/></Suspense>}
 {page.cardsEnabled&&isHome&&d.products_show&&<section className="sp-section"><h2>{d.products_title}</h2><div className="sp-hero-actions"><a className="sp-button" href="/templates">{d.navigation_websites}</a><a className="sp-button sp-button-light" href="/cards">{d.navigation_cards}</a></div></section>}
 {page.page==='template'&&page.template&&<section className="sp-section sp-detail"><div><a href="/templates" className="sp-text-link"> The collection</a><span className="sp-eyebrow">{page.template.category}</span><h1>{page.template.name}</h1><div className="sp-detail-price"><TemplatePrice price={page.template.price} listPrice={page.template.listPrice}/></div><p>{d.detail_description}</p><div className="sp-detail-actions"><button type="button" aria-haspopup="dialog" onClick={()=>page.template && openPreview(page.template)} className="sp-button"><Play size={14}/> {d.detail_preview}</button>{page.template.orderUrl&&<a className="sp-button sp-button-light" onClick={()=>void trackPublicAction('whatsapp_order',page.template?.id)} href={page.template.orderUrl} target="_blank" rel="noopener noreferrer"><WhatsApp/> {d.detail_order}</a>}<a onClick={()=>void trackPublicAction('contact_click',page.template?.id)} href={'/contact?template='+page.template.slug} className="sp-text-link">{d.detail_contact}</a></div><div className="sp-detail-notes"><span><Check size={15}/> Prepared by our studio</span><span><Check size={15}/> Your content, your celebration</span><span><Check size={15}/> One link to share with your guests</span></div></div><button type="button" aria-haspopup="dialog" onClick={()=>page.template && openPreview(page.template)} className="sp-detail-art">{page.template.image&&<img src={page.template.image} alt={page.template.name+' invitation design'}/>}<span><Play size={16}/> Step inside the invitation</span></button></section>}

 {page.page==='contact'&&<section className="sp-section sp-contact"><div><h1>{d.contact_title}</h1><p>{d.contact_description}</p>{(page.whatsapp||page.instagram)&&<div className="sp-contact-channels">{page.whatsapp&&<a href={page.whatsapp} target="_blank" rel="noopener noreferrer" className="sp-button sp-button-light"><WhatsApp/> {d.contact_whatsapp}</a>}{page.instagram&&<a href={page.instagram} target="_blank" rel="noopener noreferrer" className="sp-button sp-button-light"><Instagram size={18}/> {d.contact_instagram}</a>}</div>}<address className="sp-business-contact"><strong>{page.business.business_name}</strong>{page.business.business_place&&<p>{page.business.business_place}</p>}{page.business.business_phone&&<p><a href={'tel:'+page.business.business_phone.replace(/[^+0-9]/g,'')}>{page.business.business_phone}</a></p>}{page.business.business_email&&<p><a href={'mailto:'+page.business.business_email}>{page.business.business_email}</a></p>}</address></div><Inquiry d={d} key={page.selectedCard?'card-'+page.selectedCard.id:page.selected?.id??'general'} selected={page.selected} selectedCard={page.selectedCard}/></section>}

 {['about','privacy','terms'].includes(page.page)&&<section className="sp-section sp-prose"><h1>{page.page==='about'?d.about_title:page.page==='privacy'?'Privacy policy':'Terms and conditions'}</h1>{page.page==='about'&&d.about_description?<p className="sp-custom-about">{d.about_description}</p>:page.copy&&<div dangerouslySetInnerHTML={{__html:page.copy}}/>}{page.page==='privacy'&&<PrivacyRequest/>}</section>}

 {isHome&&d.cta_show&&<section className="sp-section sp-contact atelier-inquiry" id="inquiry">
    <div><h2>{d.cta_title}</h2><p>{d.contact_description}</p>
      {page.whatsapp&&<a href={page.whatsapp} className="royal-gold"><WhatsApp/> {d.contact_whatsapp}</a>}
      {d.cta_button&&d.cta_button_url&&<a className="sp-text-link" href={d.cta_button_url}>{d.cta_button}</a>}
    </div><Inquiry d={d} selected={null} selectedCard={null}/>
 </section>}
 {page.page!=='contact'&&!isHome&&d.cta_show&&<section className="sp-final-cta"><h2>{d.cta_title}</h2>{d.cta_button&&d.cta_button_url&&<a href={d.cta_button_url} className="sp-button">{d.cta_button}</a>}</section>}


 </main><footer className="sp-footer"><div><PublicBrand name={page.brand} logo={d.navigation_logo || page.lightLogo || ''}/><p>{d.footer_copy}</p></div><nav aria-label="Footer navigation">{page.instagram&&<a href={page.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}<a href="/templates">{d.navigation_websites}</a>{page.cardsEnabled&&<a href="/cards">{d.navigation_cards}</a>}<a href="/categories">{d.navigation_categories}</a><a href="/about">{d.navigation_about}</a><a href="/contact">{d.navigation_contact}</a><a href="/privacy-policy">{d.navigation_privacy}</a><a href="/terms-and-conditions">{d.navigation_terms}</a><a href="/sitemap">{d.navigation_sitemap}</a></nav><div className="royal-footer-col"><strong>{d.navigation_categories}</strong>{page.categories.map(c=><a key={c.id} href={'/categories/'+c.slug}>{c.name}</a>)}{!page.categories.length&&<a href="/categories">{d.occasions_title}</a>}</div><div className="royal-footer-col"><strong>{d.navigation_contact}</strong>{page.business.business_place&&<span>{page.business.business_place}</span>}{page.business.business_email&&<a href={'mailto:'+page.business.business_email}>{page.business.business_email}</a>}{page.business.business_phone&&<a href={'tel:'+page.business.business_phone.replace(/[^+0-9]/g,'')}>{page.business.business_phone}</a>}{page.whatsapp&&<a href={page.whatsapp}>WhatsApp</a>}</div><div className="sp-footer-bottom"><button className="pearl-preferences" onClick={openPreferences}>Cookie settings</button><span>© {new Date().getFullYear()} {page.brand}</span></div></footer><ContactFloat url={page.whatsapp} instagram={page.instagram}/></div>

}

createRoot(document.getElementById('public-app')!).render(<Studio/>);

mountPrivacyControls();
mountLegacyFrames();
