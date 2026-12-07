import React from 'react';
import { Welcome, Couple, Countdown, Celebrations, Gratitude, ScrollRail, FallingFlowers, useReveal } from './Reference';
import { InvitationContext } from './bindings';
import { eventTypes, directions } from '../eventData';
import { MusicButton } from '../../MusicButton';
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource/amiri/arabic-400.css';
import './reference.css';
import './integration.css';

export default function RoyalWedding({data, faith}) {
    const muslim = faith === 'muslim';
    const sections = data.sections ?? [];
    const get = type => sections.find(section => section.type === type)?.payload ?? {};
    const prayers = sections.filter(section => ['dua_1','dua_2','scripture'].includes(section.type))
        .map(({payload}) => ({arabic:payload.arabic,text:payload.meaning||payload.verse,reference:payload.reference}));
    const events = sections.filter(section => eventTypes.includes(section.type)).map((section,index) => {
        const p = section.payload;
        const place = [p.venue,p.address].filter(Boolean).join(', ');
        return {id:section.id,number:String(index+1).padStart(2,'0'),title:section.show_name === false ? '' : p.title || section.label,
            date:p.date,time:p.time,venue:p.venue,address:p.address,timezone:data.timezone||'UTC',subtitle:p.description||'',
            directions:data.features?.google_maps && place ? directions(p,place) : undefined};
    });
    const family = {bride:get('blessings').bride_family || data.brideParents,groom:get('blessings').groom_family || data.groomParents};
    const blessing = muslim ? {title:get('bismillah').arabic,text:get('bismillah').meaning}
        : faith === 'christian' ? {title:'Holy Matrimony',text:'Together in faith and love'}
        : {title:'शुभ विवाह',text:'With the blessings of our families'};
    const showCountdown = sections.some(s=>s.type==='countdown') && Number.isFinite(Date.parse(data.countdownAt));
    const navigation = [{id:'home',label:'Welcome'},{id:'couple',label:'The Couple'},
        ...(showCountdown?[{id:'countdown',label:'Countdown'}]:[]),...(events.length?[{id:'events',label:'Events'}]:[])];
    useReveal();
    return <InvitationContext.Provider value={{data, faith, muslim, blessing, prayers, family, events, navigation}}>
        <div className="royal-jasmine"><div className="relative min-h-screen bg-[#692C2C] font-body text-brown overflow-x-hidden">
            {!data.embedded && <><FallingFlowers/><ScrollRail/></>}
            <main className="relative z-10"><Welcome/><Couple/>{showCountdown && <Countdown/>}{events.length>0 && <Celebrations/>}</main>
            <Gratitude/>
            {!data.embedded && data.musicUrl && data.features?.music && <MusicButton src={data.musicUrl}/>}
        </div></div>
    </InvitationContext.Provider>;
}
