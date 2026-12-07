import { useEffect, useState, type FormEvent } from 'react';

import { errorMessage, read, write } from './api';



export type Value = string | string[] | null;

export type InvitationSection = { id: string; type: string; version: number; enabled?: boolean; show_name?: boolean; payload: Record<string, Value> };

type Field = { name: string; label: string; kind: 'text' | 'textarea' | 'list' | 'date' | 'time' | 'url'; required: boolean; max?: number };

type Definition = { label: string; version: number; fields: Field[] };



export function SectionFields({sections, setSections,compact=false,historical=[],timezone}: {historical?:InvitationSection[];timezone?:string;compact?:boolean;sections: InvitationSection[]; setSections: import('react').Dispatch<import('react').SetStateAction<InvitationSection[]>>}) {

    const [definitions, setDefinitions] = useState<Record<string, Definition>>();

    const [type, setType] = useState('');

    const [error, setError] = useState('');

    useEffect(() => { let active=true; void read<{data:Record<string,Definition>}>('/api/v1/admin/invitations/section-types').then(r=>{if(active)setDefinitions(r.data)}).catch(e=>{if(active)setError(errorMessage(e))});return()=>{active=false}},[]);

    function add(sectionType = type) {
        if(sections.length>=100){setError('An invitation can contain up to 100 sections. Remove a section before adding another.');return;}

        const definition = definitions?.[sectionType];

        if (!definition) return;

        const payload: Record<string, Value> = ['bismillah','dua_1','dua_2'].includes(sectionType) ? {title: definition.label} : {};

        setSections(current => [...current, { id: crypto.randomUUID(), type: sectionType, version: definition.version, payload }]);

        setType('');

    }



    function move(index: number, direction: -1 | 1) {

        const next = index + direction;

        setSections(current => {

            const reordered = [...current];

            [reordered[index], reordered[next]] = [reordered[next], reordered[index]];

            return reordered;

        });

    }



    function change(id: string, name: string, value: Value) {

        setSections(current => current.map(section =>

            section.id === id ? { ...section, payload: { ...section.payload, [name]: value } } : section,

        ));

    }



    return <section data-event-timezone={timezone} aria-label="Events and content blocks"><h3>Events and content blocks</h3><p className="muted">Every event has its own date, time and venue. Dates use the invitation time zone. Add text blocks or prayers, leave headings blank, remove sections, or move them into the order you want. Some designs group consecutive events together. Feature settings still control which blocks are visible.</p>{error&&<p role="alert">{error}</p>}{!definitions&&<p role="status">Loading section types…</p>}{definitions&&<>

            <div className="section-header">

                <div className="lead-filter">

                    <label htmlFor="section-type">Section type</label>

                    <select id="section-type" value={type} onChange={event => setType(event.target.value)}>

                        <option value="">Choose a section type</option>

                        {Object.entries(definitions).map(([key, definition]) => <option key={key} value={key}>{definition.label}</option>)}

                    </select>

                </div>

                <button type="button" className="secondary" disabled={!type} onClick={() => add()}>Add section</button>

                <button type="button" className="secondary" onClick={() => add('custom')}>Add text block</button><button type="button" className="secondary" onClick={() => add('event')}>Add event</button>

            </div>

            {sections.length === 0 && <p className="muted">No additional sections.</p>}

            {sections.map((section, index) => {

                const definition = definitions[section.type];

                const label = definition?.label ?? section.type;

                return <details key={section.id} className={compact?'invitation-block-accordion':'invitation-block-expanded'} open={!compact||index===0}><summary>{index+1}. {String(section.payload.title||label)} <small>{section.enabled===false?'Hidden':'Shown'} · {label}</small></summary><fieldset className="section-editor-item" data-section-type={section.type} data-section-enabled={section.enabled!==false}>

                    <legend>{label}</legend><label className="check"><input type="checkbox" checked={section.enabled !== false} onChange={event => setSections(current => current.map(item => item.id === section.id ? {...item, enabled:event.target.checked} : item))}/> Show this section on the invitation</label>

                    {['event','nikah','walima','reception'].includes(section.type)&&<label className="check"><input type="checkbox" checked={section.show_name!==false} onChange={event=>setSections(current=>current.map(item=>item.id===section.id?{...item,show_name:event.target.checked}:item))}/> Show event name</label>}

                    {definition?.fields.some(field=>field.name==='title') && !['event','nikah','walima','reception'].includes(section.type)&&<label className="check"><input type="checkbox" checked={section.show_name!==false} onChange={event=>setSections(current=>current.map(item=>item.id===section.id?{...item,show_name:event.target.checked}:item))}/> Show title</label>}

                    {definition && definition.fields.length === 0 && <p className="muted">Uses the invitation’s saved details or uploaded media.</p>}

                    {definition?.fields.map(field => {

                        const value = field.name === 'title' && ['bismillah','dua_1','dua_2'].includes(section.type) && !Object.hasOwn(section.payload,'title') ? definition.label : section.payload[field.name];

                        const text = Array.isArray(value) ? value.join('\n') : value ?? '';

                        return <label key={field.name}>{field.name==='title'&&['bismillah','dua_1','dua_2'].includes(section.type)?'Heading shown to guests':field.label}

                            {field.kind === 'textarea' || field.kind === 'list'

                                ? <textarea name={`sections.${index}.payload.${field.name}`} rows={3} data-required={field.required && section.enabled !== false} value={text} maxLength={field.kind === 'textarea' ? field.max : undefined}

                                    dir={field.name === 'arabic' ? 'rtl' : undefined}

                                    onChange={event => change(section.id, field.name, field.kind === 'list' ? event.target.value.split('\n') : event.target.value)} />

                                : <input name={`sections.${index}.payload.${field.name}`} type={field.kind} data-preserve-historical={historical.some(s=>s.id===section.id)?'true':undefined} data-original-value={String(historical.find(s=>s.id===section.id)?.payload[field.name]??'')} data-required={field.required && section.enabled !== false} value={text} maxLength={field.max}

                                    min={field.kind === 'date' ? '1900-01-01' : undefined}

                                    max={field.kind === 'date' ? '9999-12-31' : undefined}

                                    onChange={event => change(section.id, field.name, event.target.value)} />}

                        </label>;

                    })}

                    <div className="form-actions">

                        <button type="button" className="secondary" aria-label={`Move ${label} up`} disabled={index === 0} onClick={() => move(index, -1)}>Move up</button>

                        <button type="button" className="secondary" aria-label={`Move ${label} down`} disabled={index === sections.length - 1} onClick={() => move(index, 1)}>Move down</button>

                        <button type="button" className="link-button danger" aria-label={`Remove ${label}`} onClick={() => setSections(current => current.filter(item => item.id !== section.id))}>Remove</button>

                    </div>

                </fieldset></details>;

            })}

</>}</section>;

}



export default function SectionEditor<T>({ invitationId, revision, stored, onSaved, close,timezone }: {
    timezone?:string;

    invitationId: number;

    revision: number;

    stored: InvitationSection[];

    onSaved: (record: T) => void;

    close: () => void;

}) {

    const [sections, setSections] = useState(stored);

    const [error, setError] = useState('');

    const [busy, setBusy] = useState(false);



    async function save(event: FormEvent<HTMLFormElement>) {

        event.preventDefault();

        setBusy(true);

        setError('');

        const prepared = sections.map(section => ({

            ...section,

            payload: Object.fromEntries(Object.entries({

                

                ...section.payload,

            }).map(([key, value]) => [

                key, Array.isArray(value) ? value.map(line => line.trim()).filter(Boolean) : value?.trim() || null,

            ])),

        }));



        try {

            const { data } = await write<{ data: T }>(`/api/v1/admin/invitations/${invitationId}/sections`, 'PUT', { revision, sections: prepared });

            onSaved(data);

        } catch (failure) {

            setError(errorMessage(failure));

        } finally {

            setBusy(false);

        }

    }



    return <section className="panel lead-state" aria-label="Invitation sections editor">

        <h2>Invitation sections</h2>

        <p className="muted">Add multiple text blocks in any category. Leave a title blank or turn off Show title to display only its content. Turn off Show this section to hide the entire block without deleting it.</p>

        {error && <p className="message error" role="alert">{error}</p>}

        <form noValidate data-event-timezone={timezone} onSubmit={save}><fieldset disabled={busy}><SectionFields timezone={timezone} historical={stored} sections={sections} setSections={setSections}/>

            <div className="form-actions">

                <button type="submit" className="primary">Save sections</button>

                <button type="button" className="secondary" onClick={close}>Cancel</button>

            </div>

        </fieldset></form>

    </section>;

}

