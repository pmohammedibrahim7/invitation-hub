import {useState,type FormEvent} from 'react';
import type {InvitationSection} from './SectionEditor';
import {write,errorMessage} from './api';

export default function PrayerHeadings<T>({id,revision,sections,onSaved}:{id:number;revision:number;sections:InvitationSection[];onSaved:(record:T)=>void}){
 const prayers=sections.filter(s=>['bismillah','dua_1','dua_2'].includes(s.type));
 const [values,setValues]=useState(()=>Object.fromEntries(prayers.map(s=>[s.id,{title:Object.hasOwn(s.payload,'title')?String(s.payload.title??''):s.type==='dua_1'?'Dua 1':s.type==='dua_2'?'Dua 2':'Bismillah',show:s.show_name!==false}])));
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 if(!prayers.length)return null;
 async function save(event:FormEvent){event.preventDefault();setBusy(true);setError('');try{const updated=sections.map(s=>values[s.id]?{...s,show_name:values[s.id].show,payload:{...s.payload,title:values[s.id].title.trim()||null}}:s);const {data}=await write<{data:T}>(`/api/v1/admin/invitations/${id}/sections`,'PUT',{revision,sections:updated});onSaved(data)}catch(e){setError(errorMessage(e))}finally{setBusy(false)}}
 return <section className="prayer-heading-settings" aria-label="Prayer headings"><h3>Prayer headings</h3><p className="muted">Rename the headings your guests see. Leave a heading blank or turn off Show title to keep the prayer text without a heading. Hide the whole prayer in Edit sections.</p><form noValidate onSubmit={save}><fieldset disabled={busy}>{prayers.map((s,i)=><div key={s.id} className="prayer-heading-row"><label>{s.type==='bismillah'?'Bismillah heading':s.type==='dua_1'?'First Dua heading':'Second Dua heading'}<input type="text" maxLength={160} value={values[s.id].title} onChange={e=>setValues(v=>({...v,[s.id]:{...v[s.id],title:e.target.value}}))} placeholder="Heading shown to guests (optional)"/></label><label className="check"><input type="checkbox" checked={values[s.id].show} onChange={e=>setValues(v=>({...v,[s.id]:{...v[s.id],show:e.target.checked}}))}/>Show title</label>{s.enabled===false&&<small>This prayer is currently hidden.</small>}</div>)}{error&&<p role="alert" className="message error">{error}</p>}<button type="submit" className="primary">{busy?'Saving…':'Save prayer headings'}</button></fieldset></form></section>
}
