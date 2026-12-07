import {read,write} from '../admin/api';

export type Preferences={decided:boolean;analytics:boolean;external_content:boolean;version:string};
let state:Preferences={decided:false,analytics:false,external_content:false,version:'2026-11-22'};
let ready=false;
let pending:Promise<void>|undefined;
const listeners=new Set<()=>void>();
let currentPage:{page:string;key:string;template_id?:number}|undefined;
let tracked='';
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
 try{await write('/api/v1/privacy/visit','POST',{page:currentPage.page,...(currentPage.template_id?{template_id:currentPage.template_id}:{})})}catch{/* Optional statistics never interrupt browsing. */}
}
export function trackPublicPage(page:string,key:string,template_id?:number){currentPage={page,key,template_id};void (pending?refreshPrivacy():initializePrivacy()).then(record)}
export function initializePrivacy(){
 return pending??=(async()=>{try{state=(await read<{data:Preferences}>('/api/v1/privacy/preferences')).data}catch{/* Fail closed: optional processing remains disabled. */}finally{ready=true;changed()}})();
}
export async function savePreferences(analytics:boolean,external_content:boolean,adult:boolean){
 const result=await write<{data:Preferences}>('/api/v1/privacy/preferences','PUT',{analytics,external_content,version:state.version,...(analytics||external_content?{adult}: {})});
 state=result.data;changed();channel?.postMessage('changed');if(!analytics)tracked='';else void record();
}

export async function trackPublicAction(event:'template_preview'|'whatsapp_order'|'contact_click'|'inquiry_sent',template_id?:number){
 if(!state.analytics||!currentPage)return;
 try{await write('/api/v1/privacy/visit','POST',{page:currentPage.page,event,...(template_id?{template_id}:{})})}catch{}
}
