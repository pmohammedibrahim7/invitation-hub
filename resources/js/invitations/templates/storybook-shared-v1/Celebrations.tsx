import ExternalFrame from '../../../privacy/ExternalFrame';
import {directions,mapEmbed} from '../eventData';
import type {InvitationRenderData} from '../renderer';
import {SectionHeading} from '../../SectionHeading';
import type {StoryDesign} from './Artwork';

type Event=NonNullable<InvitationRenderData['sections']>[number];
type Props={event:Event;data:InvitationRenderData};
const value=(event:Event,key:string)=>typeof event.payload[key]==='string'?String(event.payload[key]):'';
const place=(event:Event)=>[value(event,'venue'),value(event,'address')].filter(Boolean).join(', ');
function day(event:Event){const raw=value(event,'date'),date=new Date(raw+'T12:00:00Z');return Number.isFinite(date.getTime())?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(date):raw}
function When({event,data}:Props){return <div className="sb-when"><time dateTime={value(event,'date')}>{day(event)}</time>{value(event,'time')&&<span>{value(event,'time')} <small>{data.timezone}</small></span>}</div>}
function Place({event}:Pick<Props,'event'>){return <div className="sb-place"><strong>{value(event,'venue')}</strong>{value(event,'address')&&<p>{value(event,'address')}</p>}</div>}
function Actions({event,data}:Props){
 const raw=value(event,'date'),end=new Date(raw+'T12:00:00Z');let calendar='';
 if(Number.isFinite(end.getTime())){end.setUTCDate(end.getUTCDate()+1);calendar='https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:`${event.label}: ${data.groom} & ${data.bride}`,dates:raw.replaceAll('-','')+'/'+end.toISOString().slice(0,10).replaceAll('-',''),details:[value(event,'time'),data.timezone].filter(Boolean).join(' · '),location:place(event)})}
 return <div className="sb-event-links">{calendar&&<a href={calendar} target="_blank" rel="noopener noreferrer">Save the date</a>}{data.features?.google_maps&&place(event)&&<a href={directions(event.payload,place(event))} target="_blank" rel="noopener noreferrer">Get directions</a>}</div>;
}
function Map({event,data}:Props){return data.features?.google_maps&&place(event)?<div className="sb-event-map"><ExternalFrame title={`${event.label} location`} src={mapEmbed(event.payload,place(event))} loading="lazy" referrerPolicy="no-referrer" allowFullScreen/></div>:null}

function PrintedProgram(props:Props){return <article data-wedding-event className="sb-program-entry"><div className="sb-program-date"><When {...props}/></div><div className="sb-program-copy"><SectionHeading section={props.event}/><Place event={props.event}/><Actions {...props}/></div><Map {...props}/></article>}
function LakeItinerary(props:Props){return <article data-wedding-event className="sb-itinerary-stop"><span className="sb-itinerary-pin" aria-hidden="true"/><aside><When {...props}/></aside><div className="sb-itinerary-copy"><SectionHeading section={props.event}/><Place event={props.event}/><Actions {...props}/></div><Map {...props}/></article>}
function PearlPanel(props:Props){return <article data-wedding-event className="sb-pearl-panel"><header><span className="sb-kicker">A moment, shared with you</span><SectionHeading section={props.event}/></header><div className="sb-pearl-columns"><div><When {...props}/><Place event={props.event}/><Actions {...props}/></div><Map {...props}/></div></article>}
function TileProgram(props:Props){return <article data-wedding-event className="sb-tile-entry"><aside><span className="sb-tile-glyph" aria-hidden="true"/><When {...props}/></aside><div className="sb-tile-copy"><SectionHeading section={props.event}/><Place event={props.event}/><Actions {...props}/></div><Map {...props}/></article>}
function NightProgram(props:Props){return <article data-wedding-event className="sb-night-entry"><header><When {...props}/><SectionHeading section={props.event}/></header><Place event={props.event}/><Map {...props}/><Actions {...props}/></article>}

export function Celebrations({data,design,events}:{data:InvitationRenderData;design:StoryDesign;events:Event[]}){
 const Entry={heirloom:PrintedProgram,swan:LakeItinerary,pearl:PearlPanel,andalus:TileProgram,qamar:NightProgram}[design];
 return <section className={`sb-section sb-celebrations sb-celebrations-${design}`} id="sb-events"><header className="sb-celebrations-heading"><span className="sb-kicker">Together, for the moments that matter</span><h2>{design==='heirloom'?'The wedding programme':design==='swan'?'The day, unfolding':design==='andalus'?'An invitation to celebrate':design==='qamar'?'Our nights of celebration':'Our celebrations'}</h2></header><div className="sb-event-list">{events.map(event=><Entry key={event.id} event={event} data={data}/>)}</div></section>;
}
