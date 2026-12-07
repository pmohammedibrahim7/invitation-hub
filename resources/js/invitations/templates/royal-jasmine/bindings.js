import { createContext } from 'react';

export const InvitationContext = createContext(null);
export const flowerSprites = ['flower-jasmine','flower-rose','flower-floret','flower-petal']
    .map(name => '/images/templates/royal-jasmine/' + name + '.webp');

export function scrollToSection(id) {
    document.getElementById(id)?.scrollIntoView({behavior:'smooth', block:'start'});
}

function calendarFields(event) {
    if (!event || !/^\d{4}-\d{2}-\d{2}$/.test(event.date)) return null;
    const date = event.date.replaceAll('-','');
    const time = /^(\d{2}):(\d{2})$/.exec(event.time);
    if (time) return {start:date+'T'+time[1]+time[2]+'00', end:date+'T'+time[1]+time[2]+'00', timed:true};
    const tomorrow = new Date(event.date + 'T12:00:00Z');
    tomorrow.setUTCDate(tomorrow.getUTCDate()+1);
    return {start:date,end:tomorrow.toISOString().slice(0,10).replaceAll('-',''),timed:false};
}

export function calendarLink(event) {
    const dates = calendarFields(event);
    if (!dates) return undefined;
    return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
        action:'TEMPLATE',text:event.title,dates:dates.start+'/'+dates.end,ctz:event.timezone,
        details:event.time,location:[event.venue,event.address].filter(Boolean).join(', ')
    });
}

export function downloadEvent(event) {
    const dates = calendarFields(event);
    if (!dates) return;
    const escape = text => String(text ?? '').replaceAll('\\','\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g, c=>'\\'+c);
    const property = dates.timed ? ';TZID='+event.timezone : ';VALUE=DATE';
    const contents = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Invitation Hub//Wedding//EN','BEGIN:VEVENT',
        'UID:'+encodeURIComponent(event.id)+'@invitation-hub','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),
        'DTSTART'+property+':'+dates.start,...(dates.timed ? [] : ['DTEND'+property+':'+dates.end]),
        'SUMMARY:'+escape(event.title),'LOCATION:'+escape([event.venue,event.address].filter(Boolean).join(', ')),
        'END:VEVENT','END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([contents],{type:'text/calendar;charset=utf-8'}));
    const link = document.createElement('a'); link.href=url;link.download='wedding-event.ics';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
}
