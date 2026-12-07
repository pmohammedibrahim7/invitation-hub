import TemplatePrice from '../TemplatePrice';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {Flower2, Sparkles, BadgeCheck, CirclePlay, MessageCircle, ArrowRight, X, Layers, PenLine, Send, Palette, ChevronDown, Menu} from 'lucide-react';
import type {Card, Category, Page} from './main';
import defaults from './site-design.json';
type Design=typeof defaults;

function DesignMenu({label,links}:{label:string;links:Design['navigation_links']}){
    const [mode,setMode]=useState<'closed'|'hover'|'open'>('closed');
    const group=useRef<HTMLDivElement>(null);
    const trigger=useRef<HTMLButtonElement>(null);
    useEffect(()=>{
        if(mode==='closed')return;
        const outside=(event:PointerEvent)=>{
            if(!group.current?.contains(event.target as Node))setMode('closed');
        };
        document.addEventListener('pointerdown',outside);
        return()=>document.removeEventListener('pointerdown',outside);
    },[mode]);
    if(!links.length)return null;
    return <div className="royal-design-menu" ref={group}
        onPointerEnter={e=>{if(e.pointerType==='mouse'&&matchMedia('(min-width:941px)').matches)setMode(current=>current==='closed'?'hover':current)}}
        onPointerLeave={()=>setMode(current=>current==='hover'?'closed':current)}
        onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setMode('closed')}}
        onKeyDown={e=>{if(e.key==='Escape'&&mode!=='closed'){e.stopPropagation();setMode('closed');trigger.current?.focus()}}}>
        <button ref={trigger} aria-expanded={mode!=='closed'} aria-controls="design-occasions" onClick={()=>setMode(current=>current==='open'?'closed':'open')}><span>{label}</span><ChevronDown size={14} className="royal-design-arrow" aria-hidden="true"/></button>
        {mode!=='closed'&&<div className="royal-design-panel" id="design-occasions" onClick={e=>{if((e.target as Element).closest('a'))setTimeout(()=>setMode('closed'),0)}}>
            {links.map((link,index)=><a key={index} href={link.href}>{link.label}</a>)}
        </div>}
    </div>
}

export function PublicBrand({name, logo, lightLogo}: {name: string; logo: string; lightLogo?: string}) {
    const hasAlternate = lightLogo && logo && lightLogo !== logo;
    return <a href="/" className="sp-brand" aria-label={name}>
        {hasAlternate ? <>
            <img className="public-business-logo public-business-logo-dark" src={logo} alt=""/>
            <img className="public-business-logo public-business-logo-light" src={lightLogo} alt=""/>
        </> : (logo || lightLogo) ? <img className="public-business-logo" src={logo || lightLogo} alt=""/> : <>
            <span className="royal-mark" aria-hidden="true"><Flower2/></span>
            {name}
        </>}
    </a>;
}

export function RoyalHeader({page,d}:{page:Page;d:Design}){
    const links = (d.navigation_links ?? defaults.navigation_links).filter(link => {
        const url = new URL(link.href, location.origin);
        if (!page.cardsEnabled && /^\/cards(?:\/|$)/.test(url.pathname)) return false;
        const occasion = url.pathname === '/categories' ? url.searchParams.get('occasion') : null;
        return !occasion || (page.availableOccasions ?? []).some(category => matchesOccasion(category, occasion));
    });
    const [open,setOpen]=useState(false);
    const toggle=useRef<HTMLButtonElement>(null);
    return <>
        <header className="sp-header royal-header" data-glass={false} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);toggle.current?.focus()}}}>
            <PublicBrand name={page.brand} logo={d.navigation_logo} lightLogo={page.lightLogo}/>
            <button ref={toggle} className="royal-menu" aria-label={open?'Close navigation menu':'Open navigation menu'} aria-controls="royal-links" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={22} aria-hidden="true"/>:<Menu size={22} aria-hidden="true"/>}</button>
            <nav aria-label="Main navigation" id="royal-links" data-open={open} onClick={e=>{if((e.target as Element).closest('a'))setOpen(false)}}>
                {d.occasions_show&&<a href="/#collections">Collections</a>}
                <DesignMenu label={d.navigation_design} links={links}/>
                {page.cardsEnabled&&<a href="/cards">{d.navigation_cards}</a>}
                {d.process_show&&<a href="/#how-it-works">{d.navigation_process}</a>}
                <a href="/contact">Inquire</a>
                {page.whatsapp&&<a className="royal-gold" href={page.whatsapp}><MessageCircle size={16}/> WhatsApp studio</a>}
            </nav>
        </header>
    </>;
}

export function RoyalHero({d,page,onPreview}:{d:Design;page:Page;onPreview:(card:Card)=>void}){
    const demo=page.heroTemplate;
    const total=page.categories.reduce((count,category)=>count+category.count,0);
    return <section className="atelier-hero">
        <img className="atelier-palace-backdrop" src={d.hero_image_palace} alt=""/>
        <div className="atelier-hero-inner">
            <div className="atelier-copy">
                <span className="atelier-label"><Sparkles size={15}/>{d.hero_label}</span>
                <h1>{d.hero_title} <em>{d.hero_emphasis}</em></h1>
                <p>{d.hero_description}</p>
                <div className="atelier-actions">
                    {d.hero_button&&d.hero_button_url&&<a href={d.hero_button_url} className="royal-gold">{d.hero_button}<ArrowRight size={16}/></a>}
                    {page.whatsapp?<a className="atelier-chat" href={page.whatsapp}><MessageCircle size={17}/>WhatsApp inquiry</a>:d.hero_secondary&&d.hero_secondary_url&&<a href={d.hero_secondary_url}>{d.hero_secondary}</a>}
                </div>
                <dl className="atelier-facts">{total>0&&<div><dt>{total}</dt><dd>Invitation designs</dd></div>}
                    {page.categories.length>0&&<div><dt>{page.categories.length}</dt><dd>Occasions</dd></div>}
                    <div><dt>One link</dt><dd>To share with guests</dd></div>
                </dl>
            </div>
            <div className="atelier-piece">
                <div className="atelier-portrait">
                    <img src={d.hero_image_palace} alt="Noor Bagh palace gardens at dusk" fetchPriority="high"/>
                    <div className="atelier-palace-title"><span>Moonlit palace</span><strong>Noor Bagh</strong></div>
                </div>
                <div className="atelier-seal"><div><strong>{demo?.name ?? 'Noor Bagh'}</strong>{demo&&<small>{d.hero_art_caption}</small>}</div>
                    {demo&&<button onClick={()=>onPreview(demo)} aria-haspopup="dialog"><CirclePlay size={17}/> Open demo</button>}</div>
                <span className="atelier-badge"><BadgeCheck size={16}/> Personalised stationery</span>
            </div>
        </div>
    </section>;
}

const occasionAliases: Record<string, string> = {
    weddings: 'wedding-invitation-websites',
    birthdays: 'birthday-party',
};

function matchesOccasion(category: Pick<Category,'name'|'slug'>, value: string) {
    const requested = value.trim().toLowerCase();
    const slug = Object.hasOwn(occasionAliases, requested) ? occasionAliases[requested] : requested;
    return category.slug === slug || category.name.toLowerCase() === requested;
}

export function OccasionShowcase({items,d}:{items:Category[];d:Design}){
    const options = items.filter(item => item.count > 0);
    const requested = new URLSearchParams(location.search).get('occasion') ?? '';
    const [active,setActive] = useState(() => options.find(item => matchesOccasion(item, requested))?.slug);
    const option = options.find(item => item.slug === active) ?? options[0];
    if (!option) return null;
    const tiles = option.children?.length ? option.children : [option];
    return <section className="sp-section atelier-collections" id="collections">
        <div className="atelier-heading"><small>Royal collections</small><h2>{d.occasions_title}</h2><p>{d.occasions_description}</p></div>
        <div className="royal-tabs" aria-label="Filter by occasion">{options.map(item=><button key={item.slug} aria-pressed={item.slug===option.slug} onClick={()=>setActive(item.slug)}>{item.name}</button>)}</div>
        <div className="atelier-tiles" aria-live="polite">{tiles.map(item=><a href={'/categories/'+item.slug} key={item.slug}>
            {item.image&&<img alt="" loading="lazy" src={item.image}/>}<div><h3>{item.name}</h3><small>{item.count} {item.count===1?'design':'designs'}</small></div>
        </a>)}</div>
    </section>;
}

export function Timeline({d}:{d:Design}){
    const steps:[string,string,ReactNode][]=[
        [d.process_item1,d.process_copy1,<Layers/>],[d.process_item2,d.process_copy2,<PenLine/>],
        [d.process_personalize_title,d.process_personalize_copy,<Palette/>],[d.process_item3,d.process_copy3,<Send/>],
    ];
    return <section className="sp-section atelier-process" id="how-it-works">
        <div className="atelier-heading"><small>The royal experience</small><h2>{d.process_title}</h2></div>
        <ol>{steps.map(([title,description,icon],index)=><li key={index}>{icon}<small>Step {index+1}</small><h3>{title}</h3><p>{description}</p></li>)}</ol>
    </section>;
}

export function QuickPreview({card,onClose}:{card:Card;onClose:()=>void}){
    const dialog=useRef<HTMLDialogElement>(null);
    useEffect(()=>{
        const node=dialog.current!;node.showModal();
        const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
        return()=>{node.close();document.body.style.overflow=overflow};
    },[]);
    return <dialog className="royal-dialog" ref={dialog} aria-label={card.name+' live preview'} onCancel={onClose} onClick={e=>{if(e.target===dialog.current)onClose()}}>
        <header><div><strong>{card.name}</strong><TemplatePrice price={card.price} listPrice={card.listPrice}/></div><a href={'/templates/'+card.slug}>Design details</a><button aria-label="Close preview" autoFocus onClick={onClose}><X/></button></header>
        <iframe src={'/templates/'+card.slug+'/demo?embedded=1'} title={card.name+' sample invitation'}/>
    </dialog>
}
