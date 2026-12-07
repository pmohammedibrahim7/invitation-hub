export function eventClock(zone='Asia/Kolkata',now=new Date()){
 try{const parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);const val=(key:string)=>parts.find(p=>p.type===key)?.value??'';return {date:`${val('year')}-${val('month')}-${val('day')}`,time:`${val('hour')}:${val('minute')}`}}catch{return eventClock('Asia/Kolkata',now)}
}
