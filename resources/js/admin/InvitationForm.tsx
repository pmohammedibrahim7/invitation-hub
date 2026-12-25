import { useState, useEffect, useRef, type FormEvent } from 'react';
import {validateForm} from '../validation/forms';
import InvitationPhotos,{type InvitationPhotoFiles} from './InvitationPhotos';
import {SectionFields, type InvitationSection} from './SectionEditor';

export const invitationFields = [
    { key: 'bride', label: 'Bride name', required: true, max: 160 },
    { key: 'groom', label: 'Groom name', required: true, max: 160 },
    { key: 'bride_father', label: 'Bride’s father', max: 160 },
    { key: 'bride_mother', label: 'Bride’s mother', max: 160 },
    { key: 'groom_father', label: 'Groom’s father', max: 160 },
    { key: 'groom_mother', label: 'Groom’s mother', max: 160 },
    { key: 'wedding_date', label: 'Main wedding / countdown date', required: true, type: 'date' },
    { key: 'wedding_time', label: 'Main wedding / countdown time', type: 'time' },
    { key: 'timezone', label: 'Time zone (IANA)', required: true, max: 64 },
    { key: 'venue', label: 'Venue name', max: 255 },
    { key: 'address', label: 'Venue address', max: 800 },
    { key: 'map_url', label: 'Google Maps link', type: 'url', max: 2048 },
] as const;

export type InvitationContent = Partial<Record<(typeof invitationFields)[number]['key'], string | null>> & {
    response_email?: string | null;
    retention_hold?: boolean; retention_hold_reason?: string|null;
    authoring_version?: number;
    sections?: InvitationSection[];
    theme_color?: string | null;
    rsvp?: { call?: boolean; whatsapp?: boolean; form?: boolean; name?: string | null; mobile?: string | null };
    sharing?: { mode?: 'default' | 'generic' | 'custom'; title?: string | null; description?: string | null };
    display_date?: string | null;
    name_size?: number | null;
    template_copy?: Record<string, string>;
};
export type Choice = { id: number; name: string; versions: {id: number; version: number; renderer_key?:string; occasion?:string; excluded_features?:string[]; initial_sections?: InvitationSection[]}[] };

const sunriseCopyFields = [
    ['hero_intro','Hero intro fallback'], ['hero_caption','Hero caption'], ['enter_label','Hero continue link'],
    ['countdown_eyebrow','Countdown eyebrow'], ['countdown_title','Countdown heading'], ['countdown_hint','Countdown reveal instruction'],
    ['events_eyebrow','Events eyebrow'], ['events_title','Events heading'], ['event_details','Event details label'], ['directions','Directions link'], ['calendar','Calendar link'],
    ['story_eyebrow','Our story eyebrow'], ['story_fallback','Default story heading'],
    ['families_eyebrow','Families eyebrow'], ['families_title','Families heading'], ['groom_family','Groom family label'], ['bride_family','Bride family label'],
    ['venue_eyebrow','Locations eyebrow'], ['venue_title','Locations heading'], ['event_venue','Event venue fallback'], ['directions_label','Get directions link'],
    ['rsvp_eyebrow','RSVP eyebrow'], ['rsvp_title','RSVP heading'], ['rsvp_button','RSVP button'],
    ['closing_eyebrow','Closing eyebrow'], ['closing_fallback','Default closing message'], ['share_label','Share invitation label'],
    ['entry_action','Intro action'], ['entry_hint','Intro instruction'], ['skip_label','Skip intro label'],
    ['countdown_revealed','Revealed countdown heading'], ['scratch_label','Scratch reveal label'], ['scratch_aria','Scratch control description'],
    ['days_label','Days countdown unit'], ['hours_label','Hours countdown unit'], ['minutes_label','Minutes countdown unit'], ['seconds_label','Seconds countdown unit'], ['countdown_button','Reveal countdown button'],
    ['rsvp_call','Call RSVP link'], ['rsvp_whatsapp','WhatsApp RSVP link'], ['rsvp_preview','RSVP preview note'], ['rsvp_received','RSVP received confirmation'],
    ['guest_name','Guest name label'], ['attending','Attendance question'], ['choose_answer','Attendance prompt'], ['yes_label','Yes answer'], ['no_label','No answer'],
    ['guest_count','Guest count label'], ['guest_message','Guest message label'], ['send_rsvp','Submit RSVP button'],
    ['nav_events','Top navigation events link'], ['nav_action','Top navigation envelope link'],
] as const;
const timezoneChoices = ['Asia/Kolkata','Asia/Colombo','Asia/Dubai','Asia/Dhaka','Asia/Singapore','Europe/London','America/New_York','America/Los_Angeles','UTC'];
function validTimezone(value: string | null | undefined): value is string {
    if (!value) return false;
    try { new Intl.DateTimeFormat('en', { timeZone: value }); return true; } catch { return false; }
}

export default function InvitationForm({ content, choices, selectedVersion, creating, busy, save, close, savedOccasion, savedExclusions=[], savedRendererKey, canUpload=false }: {
    content: InvitationContent;
    savedOccasion?:string; savedExclusions?:string[];
    savedRendererKey?:string;
    choices: Choice[];
    selectedVersion?: number;
    creating: boolean;
    busy: boolean;
    canUpload?:boolean;
    save: (content: InvitationContent, version?: number, musicEnabled?: boolean,photos?:InvitationPhotoFiles) => void;
    close: () => void;
}) {
    const [checkingPhotos,setCheckingPhotos]=useState(false);
    const [step,setStep]=useState(0),[photos,setPhotos]=useState<InvitationPhotoFiles>({}),[formError,setFormError]=useState('');
    const formRef=useRef<HTMLFormElement>(null);
    const steps=['Design & people','Events & content','Photos','RSVP & style','Review & save'];
    useEffect(()=>{for(const name of ['sessionStorage','localStorage'] as const){try{const storage=window[name];for(const key of ['invitation-draft','invitationDraft','studio-invitation-draft'])storage.removeItem(key)}catch{}}},[]);
    useEffect(()=>{formRef.current?.querySelector<HTMLElement>('[data-wizard-step]:not([hidden]) h3')?.focus({preventScroll:true})},[step]);
    function advance(){if(formRef.current&&validateForm(formRef.current,true)&&(!creating||Boolean(version))){setStep(value=>Math.min(4,value+1));setFormError('')}}
    const starter = (id?:number) => (choices.flatMap(c=>c.versions).find(v=>v.id===id)?.initial_sections??[]).map(s=>({...s,id:crypto.randomUUID(),payload:{...s.payload}}));
    const [sections, setSections] = useState<InvitationSection[]>(content.sections ?? (creating ? starter(selectedVersion) : []));
    const [version, setVersion] = useState(selectedVersion??'');
    const versions=choices.flatMap(choice=>choice.versions);
    const design=versions.find(item=>item.id===Number(version));
    const isSunriseCourtyardV1=(design?.renderer_key??savedRendererKey)==='sunrise-courtyard-v1';
    const [nameSize,setNameSize]=useState(Number(content.name_size)||96);
    const browserTimezone=Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Kolkata';
    const timezoneValue=validTimezone(content.timezone)?content.timezone:(validTimezone(browserTimezone)?browserTimezone:'Asia/Kolkata');
    const timezoneOptions=[...new Set([timezoneValue,browserTimezone,...timezoneChoices])].filter(validTimezone);
    const [occasion,setOccasion]=useState(savedOccasion ?? (design ? design.occasion ?? 'Wedding' : ''));
    const occasions=[...new Set(['Wedding','Engagement','Birthday Party',...versions.map(item=>item.occasion??'Wedding')])];
    const anniversary=occasion==='Wedding Anniversary';
    function fieldLabel(field:typeof invitationFields[number]){
        if(anniversary){
            if(field.key==='bride')return 'First partner’s name';
            if(field.key==='groom')return 'Second partner’s name';
            if(field.key==='wedding_date')return 'Anniversary celebration date';
            if(field.key==='wedding_time')return 'Anniversary celebration time';
        }
        if(occasion==='Engagement' && field.key==='wedding_date')return 'Engagement date';
        if(occasion==='Engagement' && field.key==='wedding_time')return 'Engagement time';
        return field.label;
    }
    const matching=choices.map(choice=>({...choice,versions:choice.versions.filter(item=>(item.occasion??'Wedding')===occasion)})).filter(choice=>choice.versions.length);
    const exclusions=(design?.excluded_features??savedExclusions).filter(feature=>feature!=='rsvp');
    const hasDesign=!creating||Boolean(version);
    function switchOccasion(next:string){
        if(sections.length&&!window.confirm('Changing the occasion replaces the selected design and its events. Continue?'))return;
        setOccasion(next);setVersion('');setSections([]);
    }
    const [sharing, setSharing] = useState(content.sharing?.mode ?? 'default');
    const [collectResponses,setCollectResponses] = useState(Boolean(content.rsvp?.form));
    const [call, setCall] = useState(Boolean(content.rsvp?.call));
    const [whatsapp, setWhatsapp] = useState(Boolean(content.rsvp?.whatsapp));

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if(step!==4){advance();return;}
        const groups=Array.from(event.currentTarget.querySelectorAll<HTMLFieldSetElement>('[data-wizard-step]'));groups.forEach(group=>group.disabled=false);
        if(!validateForm(event.currentTarget,false)){
            validateForm(event.currentTarget,true);const invalid=event.currentTarget.querySelector('[aria-invalid=true]')?.closest<HTMLElement>('[data-wizard-step]');
            groups.forEach(group=>group.disabled=Number(group.dataset.wizardStep)!==step);
            if(invalid)setStep(Number(invalid.dataset.wizardStep));setFormError('');return;
        }
        const form = new FormData(event.currentTarget);groups.forEach(group=>group.disabled=Number(group.dataset.wizardStep)!==step);
        const value = (key: string) => String(form.get(key) ?? '').trim() || null;
        save({
            sections, authoring_version: 2, retention_hold:form.has('retention_hold'), retention_hold_reason:value('retention_hold_reason'),
            display_date:value('display_date'), name_size:form.has('name_size')?Number(form.get('name_size')):content.name_size??null,
            template_copy:isSunriseCourtyardV1?Object.fromEntries(sunriseCopyFields.map(([key])=>[key,form.has(`template_copy.${key}`)?value(`template_copy.${key}`)??'':content.template_copy?.[key]??''])):content.template_copy,
            ...Object.fromEntries(invitationFields.map(({ key }) => [key, form.has(key)?value(key):content[key]??null])),
            rsvp: { call, whatsapp, form: form.has('form'), name: value('rsvp.name'), mobile: value('rsvp.mobile') },
            response_email: collectResponses ? value('response_email') : null,
            theme_color: value('theme_color'),
            sharing: { mode: sharing, title: value('sharing.title'), description: value('sharing.description') },
        }, creating ? Number(form.get('template_version_id')) : undefined, creating ? form.has('music_enabled') : undefined,photos);
    }

    return <form ref={formRef} noValidate onSubmit={submit} className="invitation-wizard"><ol className="invitation-stepper" aria-label="Invitation steps">{steps.map((label,index)=><li key={label} aria-current={step===index?'step':undefined}><span>{index+1}</span>{label}</li>)}</ol><p className="muted">Step {step+1} of {steps.length}. Nothing is saved or uploaded until final submission. Reloading or reopening starts fresh.</p>{formError&&<p role="alert" className="message error">{formError}</p>}
        <fieldset disabled={busy}>
            <fieldset data-wizard-step="0" hidden={step!==0} disabled={step!==0}><h3 tabIndex={-1}>Choose a design and introduce the couple</h3>{creating && <div className="lead-filter">
                <label htmlFor="invitation-occasion">Occasion category</label>
                <select id="invitation-occasion" name="occasion" data-required="true" value={occasion} onChange={e=>switchOccasion(e.target.value)}>
                    <option value="">Choose an occasion</option>{occasions.map(name=><option key={name}>{name}</option>)}
                </select>
                {occasion && !matching.length && <p role="status">No published designs are available for {occasion} yet.</p>}
                {occasion && <><label htmlFor="invitation-version">Template version</label>
                <select id="invitation-version" name="template_version_id" value={version} onChange={e=>{const id=Number(e.target.value); if(sections.length&&!window.confirm('Switching the template replaces the events and blocks below with its sample content. Continue?'))return;setVersion(id||'');setSections(starter(id))}} data-required="true">
                    <option value="">Choose a version</option>
                    {matching.map(choice => <optgroup key={choice.id} label={choice.name}>
                        {choice.versions.map(version => <option key={version.id} value={version.id}>{choice.name} · version {version.version}</option>)}
                    </optgroup>)}
                </select>
                </>}
                {choices.length === 0 && <p className="muted">Enable a template with a published version to create an invitation.</p>}
            </div>}
            <div className="invitation-fields">{hasDesign && invitationFields.filter(field=>!exclusions.includes('parents')||!field.key.endsWith('_father')&&!field.key.endsWith('_mother')).filter(field=>['bride','groom','bride_father','bride_mother','groom_father','groom_mother'].includes(field.key)).map(field => <label key={field.key}>
                {fieldLabel(field)}
                {field.key==='timezone'?<select name="timezone" data-required="true" defaultValue={timezoneValue}>{timezoneOptions.map(zone=><option key={zone} value={zone}>{zone.replaceAll('_',' ')}</option>)}</select>:<input name={field.key} type={'type' in field ? field.type : 'text'} data-required={'required' in field}
                    maxLength={'max' in field ? field.max : undefined}
                    min={field.key === 'wedding_date' ? '1900-01-01' : undefined}
                    max={field.key === 'wedding_date' ? '9999-12-31' : undefined}
                    data-preserve-historical={!creating?'true':undefined} defaultValue={content[field.key] ?? ''} />}
            </label>)}</div>
</fieldset><fieldset data-wizard-step="1" hidden={step!==1} disabled={step!==1}><h3 tabIndex={-1}>Dates, venues and invitation sections</h3><p>The main date controls the opening date and countdown. Each event below has its own date, time, venue and map. Custom blocks appear in the order you arrange them; designs may group events together.</p>            <div className="invitation-fields">{invitationFields.filter(field=>!['bride','groom','bride_father','bride_mother','groom_father','groom_mother'].includes(field.key)).map(field => <label key={field.key}>
                {fieldLabel(field)}
                {field.key==='timezone'?<select name="timezone" data-required="true" defaultValue={timezoneValue}>{timezoneOptions.map(zone=><option key={zone} value={zone}>{zone.replaceAll('_',' ')}</option>)}</select>:<input name={field.key} type={'type' in field ? field.type : 'text'} data-required={'required' in field}
                    maxLength={'max' in field ? field.max : undefined}
                    min={field.key === 'wedding_date' ? '1900-01-01' : undefined}
                    max={field.key === 'wedding_date' ? '9999-12-31' : undefined}
                    data-preserve-historical={!creating?'true':undefined} defaultValue={content[field.key] ?? ''} />}
            </label>)}</div>
            <p className="muted">The template starts with sample content. Review every event date, venue and prayer before publishing. The main date drives the countdown; events use their own dates.</p>
            {anniversary && <p>Set the anniversary milestone under Invitation introduction → Introduction, for example “25 years together”. Use the upcoming celebration date for the countdown.</p>}
            <SectionFields compact historical={creating?[]:content.sections} sections={sections} setSections={setSections}/>
            {isSunriseCourtyardV1&&<section className="selection sunrise-copy-editor" aria-label="Sunrise Courtyard wording and name size"><h3>Sunrise Courtyard wording</h3><p className="muted">Replace the template’s English labels with Tamil or any wording you prefer. Leave a field blank to use the design’s default. These changes apply only to this invitation.</p><label>Couple name size <output>{nameSize}px</output><input name="name_size" type="range" min="36" max="128" step="2" value={nameSize} onChange={event=>setNameSize(Number(event.target.value))}/></label><label>Displayed main date (optional, for Tamil or custom date wording)<input name="display_date" maxLength={120} defaultValue={content.display_date??''} placeholder="Example: 2027 ஜனவரி 30, சனிக்கிழமை"/></label><div className="invitation-fields">{sunriseCopyFields.map(([key,label])=><label key={key}>{label}<input name={`template_copy.${key}`} maxLength={240} defaultValue={content.template_copy?.[key]??''}/></label>)}</div></section>}
            </fieldset><fieldset data-wizard-step="2" hidden={step!==2} disabled={step!==2}><h3 tabIndex={-1}>Add photos — optional</h3><p>Couple photos fill the main portrait area. Gallery photos appear in the photo gallery where supported and enabled. The social image is used for custom sharing previews. Adding photos does not add an image area to a text-only design.</p>{canUpload?<InvitationPhotos value={photos} onChange={setPhotos} onChecking={setCheckingPhotos}/>:<p>Your role cannot upload and attach media. You can continue without photos.</p>}</fieldset>
            <fieldset data-wizard-step="3" hidden={step!==3} disabled={step!==3}><h3 tabIndex={-1}>Choose guest responses and appearance</h3><p>These settings control contact buttons, RSVP form, supported colour presets and the preview shown when sharing the link.</p>{creating && !exclusions.includes('music') && <section className="selection" aria-label="Invitation music"><h3>Invitation music</h3><label className="check"><input type="checkbox" name="music_enabled" defaultChecked/> Enable music for this invitation</label><p className="muted">After saving, attach an audio track under Invitation media → Music. Global and template music settings still apply. Guests can play or pause the track.</p></section>}
            {!anniversary && occasion!=='Engagement' && <label>Invitation color theme<select name="theme_color" defaultValue={content.theme_color ?? ''}><option value="">Design default</option><option value="wine">Wine & gold</option><option value="rose">Rose & ivory</option><option value="emerald">Emerald & gold</option><option value="marigold">Marigold & vermilion</option><option value="indigo">Indigo & brass</option><option value="ivory">Ivory & sandalwood</option></select><small>Color presets apply to Hindu, Tamil, Christian and palace wedding designs; you can try them in the preview.</small></label>}
            {!exclusions.includes('rsvp') && <section className="selection" aria-label="RSVP options">
                <h3>RSVP options</h3>
                <label className="check"><input type="checkbox" checked={call} onChange={event => setCall(event.target.checked)} /> Call RSVP</label>
                <label className="check"><input type="checkbox" checked={whatsapp} onChange={event => setWhatsapp(event.target.checked)} /> WhatsApp RSVP</label>
                <label className="check"><input type="checkbox" name="form" checked={collectResponses} onChange={event=>{setCollectResponses(event.target.checked);if(event.target.checked)setSections(items=>items.map(item=>item.type==='rsvp_block'?{...item,enabled:true}:item))}} /> Enable guest RSVP form</label>
                {collectResponses && <label>Customer email for viewing responses<input name="response_email" type="email" data-required="true" maxLength={254} defaultValue={content.response_email ?? ''}/><small>After publishing, share the separate response link with your customer. We email their sign-in link to this address.</small></label>}
                {(call || whatsapp) && <>
                    <label>RSVP contact name<input name="rsvp.name" maxLength={160} defaultValue={content.rsvp?.name ?? ''} data-required="true" /></label>
                    <label>RSVP mobile (international format)<input name="rsvp.mobile" data-rule="e164" type="tel" maxLength={16} defaultValue={content.rsvp?.mobile ?? ''} data-required="true" /></label>
                </>}
            </section>}
            <div className="lead-filter">
                <label htmlFor="invitation-sharing">Social preview</label>
                <select id="invitation-sharing" value={sharing} onChange={event => setSharing(event.target.value as typeof sharing)}>
                    <option value="default">Names and event date</option><option value="generic">Generic</option><option value="custom">Custom text</option>
                </select>
            </div>
            {sharing === 'custom' && <>
                <label>Share title<input name="sharing.title" maxLength={120} defaultValue={content.sharing?.title ?? ''} data-required="true" /></label>
                <label>Share description<textarea name="sharing.description" rows={3} maxLength={240} defaultValue={content.sharing?.description ?? ''} /></label>
            </>}
</fieldset><fieldset data-wizard-step="4" hidden={step!==4} disabled={step!==4}><h3 tabIndex={-1}>Review before saving</h3><p>{creating?'This creates a private draft. Preview it and publish when ready; guests cannot see a draft.':'Review your changes carefully. Saving updates this invitation; its publication status stays the same.'}</p><dl className="invitation-review"><dt>Design</dt><dd>{choices.find(c=>c.versions.some(v=>v.id===Number(version)))?.name??'Current saved design'}</dd><dt>People</dt><dd>{['bride','groom'].map(name=>(formRef.current?.elements.namedItem(name) as HTMLInputElement|null)?.value||'Not entered').join(' & ')}</dd><dt>Main date</dt><dd>{(formRef.current?.elements.namedItem('wedding_date') as HTMLInputElement|null)?.value||'Not entered'}</dd><dt>Events / content blocks</dt><dd>{sections.length} blocks · {sections.filter(s=>['event','nikah','walima','reception'].includes(s.type)&&s.enabled!==false).length} visible events</dd><dt>New photos</dt><dd>{Object.values(photos).reduce((total,files)=>total+files.length,0)} · optional; processed after saving</dd></dl><section className="selection"><h3>Automatic privacy cleanup</h3><p>Invitation records, responses and unshared attached media are scheduled for erasure three calendar months after the final event day ends, in the invitation time zone.</p><label className="check"><input type="checkbox" name="retention_hold" defaultChecked={content.retention_hold}/> Legal retention hold — exclude this invitation and its linked inquiry from cleanup</label><label>Reason for legal hold<input name="retention_hold_reason" maxLength={500} defaultValue={content.retention_hold_reason??''}/></label></section>
            </fieldset><div className="form-actions wizard-actions">
                {step>0&&<button type="button" className="secondary" onClick={()=>setStep(value=>value-1)}>Back</button>}{step<4?<button type="button" className="primary" disabled={checkingPhotos} onClick={advance}>Next: {steps[step+1]}</button>:<button type="submit" className="primary" disabled={checkingPhotos||(creating && choices.length === 0)}>{busy?'Saving…':creating?'Create invitation':'Save invitation'}</button>}
                <button type="button" className="secondary" onClick={close}>Cancel</button>
            </div>
        </fieldset>
    </form>;
}
