import {read,write} from '../admin/api';

export type Preferences={decided:boolean;analytics:boolean;external_content:boolean;version:string};
let state:Preferences={decided:false,analytics:false,external_content:false,version:'2026-11-22'};
let ready=false;
let pending:Promise<void>|undefined;
const listeners=new Set<()=>void>();
let currentPage:{page:string;key:string;template_id?:number}|undefined;
let tracked='';
let pixelLoaded=false;
let pixelInitialized='';
const changed=()=>listeners.forEach(listener=>listener());
const channel=typeof window==='undefined'||typeof BroadcastChannel==='undefined'?undefined:new BroadcastChannel('studio-privacy');
if(channel)channel.onmessage=()=>{void refreshPrivacy()};
export async function refreshPrivacy(){try{state=(await read<{data:Preferences}>('/api/v1/privacy/preferences')).data;changed()}catch{/* Keep optional data processing closed on an unavailable service. */state={...state,analytics:false,external_content:false};changed()}}
export function notifyPrivacyChanged(){channel?.postMessage('changed')}
export const subscribe=(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener)}};
export const getPreferences=()=>state;
export const isPrivacyReady=()=>ready;
export function openPreferences(){window.dispatchEvent(new Event('studio-privacy-open'))}
async function record(){
 if(!state.analytics||!currentPage||tracked===currentPage.key)return;
 tracked=currentPage.key;
 sendMetaPageView();
 try{await write('/api/v1/privacy/visit','POST',{page:currentPage.page,...(currentPage.template_id?{template_id:currentPage.template_id}:{})})}catch{/* Optional statistics never interrupt browsing. */}
}
function pixelId(){return document.querySelector<HTMLMetaElement>('meta[name="meta-pixel-id"]')?.content.trim()??''}
function sendMetaPageView(){
 const id=pixelId();
 if(!state.analytics||!id||!/^\d{5,20}$/.test(id))return;
 type MetaFbq=((...args:unknown[])=>void)&{callMethod?: (...args:unknown[])=>void;queue:unknown[];loaded:boolean;version:string;push?: (...args:unknown[])=>void};
 const w=window as Window&{fbq?:MetaFbq;_fbq?:MetaFbq};
 if(!w.fbq){const fbq:MetaFbq=(...args:unknown[])=>{if(fbq.callMethod)fbq.callMethod(...args);else fbq.queue.push(args)};fbq.queue=[];fbq.loaded=true;fbq.version='2.0';fbq.push=fbq;w.fbq=fbq;w._fbq=fbq}
 if(!pixelLoaded){pixelLoaded=true;const script=document.createElement('script');script.async=true;script.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(script)}
 w.fbq?.('consent','grant');
 if(pixelInitialized!==id){w.fbq?.('init',id);pixelInitialized=id}
 w.fbq?.('track','PageView');
}
export function trackPublicPage(page:string,key:string,template_id?:number){currentPage={page,key,template_id};void (pending?refreshPrivacy():initializePrivacy()).then(record)}
export function initializePrivacy(){
 return pending??=(async()=>{try{state=(await read<{data:Preferences}>('/api/v1/privacy/preferences')).data}catch{/* Fail closed: optional processing remains disabled. */}finally{ready=true;changed()}})();
}
export async function savePreferences(analytics:boolean,external_content:boolean,adult:boolean){
 const result=await write<{data:Preferences}>('/api/v1/privacy/preferences','PUT',{analytics,external_content,version:state.version,...(analytics||external_content?{adult}: {})});
 state=result.data;changed();channel?.postMessage('changed');if(!analytics){tracked='';(window as Window&{fbq?: (...args:unknown[])=>void}).fbq?.('consent','revoke')}else void record();
}

export async function trackPublicAction(event:'template_preview'|'whatsapp_order'|'contact_click'|'inquiry_sent',template_id?:number){
 if(!state.analytics||!currentPage)return;
 if(event==='inquiry_sent'){sendMetaLead()}
 try{await write('/api/v1/privacy/visit','POST',{page:currentPage.page,event,...(template_id?{template_id}:{})})}catch{}
}
function sendMetaLead(){
 const id=pixelId();if(!id||!/^\d{5,20}$/.test(id))return;
 if(!pixelLoaded)sendMetaPageView();
 const w=window as Window&{fbq?: (...args:unknown[])=>void};
 w.fbq?.('track','Lead');
}
