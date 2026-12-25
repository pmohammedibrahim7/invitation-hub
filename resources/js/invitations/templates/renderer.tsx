import { Component, lazy, Suspense, useEffect, useMemo, useRef, type ComponentType, type ReactNode } from 'react';
import { finishInitialInvitationLoad } from '../ready';
import { MusicButton } from '../MusicButton';
import {useInvitationMotion} from '../useInvitationMotion';
import './royal-gold.css';

export type InvitationRenderData = {
    authoringVersion?: number;
    themeColor?: string | null; preview?: boolean; couplePhoto?: string | null;
    bride: string;
    groom: string;
    weddingDate: string;
    displayDate?: string;
    nameSize?: number;
    templateCopy?: Record<string, string>;
    venue?: string;
    accent?: string;
    embedded?: boolean;
    countdownAt?: string;
    timezone?: string;
    weddingTime?: string;
    address?: string;
    mapUrl?: string;
    groomParents?: string;
    brideParents?: string;
    musicUrl?: string;
    rsvp?: { call: boolean; whatsapp: boolean; form: boolean; mobile?: string; name?: string };
    demo?: boolean;
    inquiryUrl?: string;
    features?: Record<string, boolean>;
    sections?: Array<{ id: string; type: string; label: string; enabled?: boolean; show_name?: boolean; payload: Record<string, string | string[]> }>;
};

const modules = import.meta.glob<{ default: ComponentType<InvitationRenderData> }>('./*-v*.tsx');
const renderers = Object.fromEntries(Object.entries(modules).map(([path, load]) => [
    path.slice(2, -4), lazy(load),
]));

// These original layouts have no music control of their own. Other renderers
// keep their themed player, so an invitation never gets a duplicate player.
const LegacyContent=lazy(()=>import('./LegacyContent'));
const legacyKeys=new Set(['engagement-rings-v1','fouzan-v1','fouzan-jasmine-v1','burgundy-velvet-v1','pearl-garden-v1','emerald-courtyard-v1','midnight-moon-v1','fs-garden-v1','sujjad-v1','nabeel-v1','tashiq-v1','nikah-storybook-v1']);
const fallbackMusic = new Set(['royal-gold-v1','royal-gold-v2','fouzan-v1']);

function LoadedRenderer({ Renderer, data, onReady,rendererKey }: {
    rendererKey:string; Renderer: ComponentType<InvitationRenderData>; data: InvitationRenderData; onReady?: () => void;
}) {
    const root = useRef<HTMLDivElement>(null);
    const authored=data.authoringVersion===2&&legacyKeys.has(rendererKey);
    const layoutData=useMemo(()=>authored?{...data,sections:[]}:data,[authored,data]);
    useInvitationMotion(root, !data.embedded, data);
    useEffect(() => { finishInitialInvitationLoad(); onReady?.(); }, [onReady]);
    return <div ref={root} className="invitation-motion-root" style={{display:'contents'}}><Renderer {...layoutData} />{authored&&<LegacyContent root={root} rendererKey={rendererKey} data={data}/>}</div>;
}

class PreviewBoundary extends Component<{children:ReactNode;onReady?:()=>void},{failed:boolean}> {
    state={failed:false};
    static getDerivedStateFromError(){return {failed:true};}
    componentDidCatch(){finishInitialInvitationLoad();this.props.onReady?.();}
    render(){return this.state.failed?<section role="alert" style={{padding:'3rem',textAlign:'center'}}><p>This invitation could not load. Please try again.</p><button type="button" onClick={()=>location.reload()}>Reload invitation</button></section>:this.props.children;}
}

function UnavailableRenderer({onReady}:{onReady?:()=>void}){
    useEffect(()=>{finishInitialInvitationLoad();onReady?.();},[onReady]);
    return <p role="alert">This renderer is unavailable in this release.</p>;
}

export function InvitationRenderer({ rendererKey, data, onReady }: {
    rendererKey: string; data: InvitationRenderData; onReady?: () => void;
}) {
    const Renderer = Object.hasOwn(renderers, rendererKey) ? renderers[rendererKey] : undefined;
    if (!Renderer) return <UnavailableRenderer onReady={onReady}/>;

    return <PreviewBoundary key={rendererKey} onReady={onReady}><Suspense fallback={onReady ? null : <p role="status">Loading invitation preview…</p>}>
        <LoadedRenderer rendererKey={rendererKey} Renderer={Renderer} data={data} onReady={onReady} />
        {fallbackMusic.has(rendererKey)&&data.musicUrl&&data.features?.music&&<MusicButton key={data.musicUrl} src={data.musicUrl}/>}
    </Suspense></PreviewBoundary>;
}
