import { adminPath } from './adminPath';
import type {InvitationPhotoFiles} from './InvitationPhotos';
import { useEffect, useState } from 'react';
import InvitationForm, { type Choice, type InvitationContent } from './InvitationForm';
import PrayerHeadings from './PrayerHeadings';
import FeatureSettings from './FeatureSettings';
import SectionEditor, { type InvitationSection } from './SectionEditor';
import MediaAttachmentsEditor from './MediaAttachmentsEditor';
import { errorMessage, read, write, upload } from './api';

type Status = 'draft' | 'published' | 'disabled';
type Row = { reference:string; lead_id:number|null; lead_reference:string|null; occasion:string; id: number; bride: string; groom: string; wedding_date: string; status: Status;expired?:boolean };
type Invitation = {
    reference:string; lead_id:number|null; lead_reference:string|null;
    occasion:string;
    id: number; revision: number; status: Status; content: InvitationContent & { sections?: InvitationSection[] };
    template_version: { defaults?:{excluded_features?:string[]}; version: number; renderer_key: string };
    expires_at?:string|null;response_url?: string|null;public_url: string; preview_url: string;
};
type Lead = { reference:string; id: number; name: string; wedding_date: string | null; template_id: number | null; converted_invitation_id: number | null };
type Rsvp = { id: number; guest_name: string; attending: boolean; guest_count: number; message: string | null; created_at: string };
type Page<T> = { data: T[]; meta: { page: number; last_page: number } };
type Editor = { mode: 'new'; lead?: Lead; choices: Choice[] }
    | { mode: 'view'; record: Invitation }
    | { mode: 'edit'; record: Invitation };

const base = '/api/v1/admin';
const endpoint = base + '/invitations';
const statuses = { draft: 'Draft', published: 'Published', disabled: 'Disabled' };

function Pagination({ page, last, change }: { page: number; last: number; change: (page: number) => void }) {
    if (last <= 1) return null;
    return <div className="lead-pagination">
        <button type="button" className="secondary" disabled={page <= 1} onClick={() => change(page - 1)}>Previous</button>
        <span>Page {page} of {last}</span>
        <button type="button" className="secondary" disabled={page >= last} onClick={() => change(page + 1)}>Next</button>
    </div>;
}

export default function Invitations({can}:{can:(key:string)=>boolean}) {
    const [filter, setFilter] = useState('');
    const [page, setPage] = useState(1);
    const [reload, setReload] = useState(0);
    const [list, setList] = useState<Page<Row>>();
    const [loading, setLoading] = useState(true);
    const [editor, setEditor] = useState<Editor>();
    const [responses, setResponses] = useState<Page<Rsvp>>();
    const [error, setError] = useState('');
    const [listError, setListError] = useState('');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);
    const [showFeatures, setShowFeatures] = useState(false);
    const [editSections, setEditSections] = useState(false);
    const [showMedia, setShowMedia] = useState(false);

    useEffect(() => {
        let active = true;
        const query = new URLSearchParams({ page: String(page) });
        if (filter) query.set('status', filter);
        setLoading(true);
        setListError('');
        void read<Page<Row>>(`${endpoint}?${query}`).then(result => {
            if (active) setList(result);
        }).catch(failure => {
            if (active) setListError(errorMessage(failure));
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => { active = false; };
    }, [page, filter, reload]);

    useEffect(() => {
        const query = new URLSearchParams(location.search);
        const invitation = query.get('invitation');
        const lead = query.get('lead');
        let active = true;
        if (!invitation && !lead && !query.has('new')) return;
        setBusy(true);
        void (async () => {
            const linked = lead && !invitation ? (await read<{ data: Lead }>(`${base}/leads/${encodeURIComponent(lead)}`)).data : undefined;
            const id = invitation;
            if (id) {
                const { data } = await read<{ data: Invitation }>(`${endpoint}/${encodeURIComponent(id)}`);
                if (active) setEditor({ mode: query.get('mode')==='edit'&&can('invitations.update')?'edit':'view', record: data });
            } else {
                const { data } = await read<{ data: Choice[] }>(endpoint + '/choices');
                if (active) setEditor({ mode: 'new', choices: data, lead: linked });
            }
        })().catch(failure => {
            if (active) setError(errorMessage(failure));
        }).finally(() => { if (active) setBusy(false); });
        return () => { active = false; };
    }, []);

    async function run(action: () => Promise<void>) {
        if (busy) return;
        setBusy(true);
        setError('');
        setNotice('');
        try {
            await action();
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    function open(id: number,edit=false) {
        void run(async () => {
            const { data } = await read<{ data: Invitation }>(`${endpoint}/${id}`);
            setResponses(undefined);
            setEditor({ mode: edit&&can('invitations.update')?'edit':'view', record: data });history.replaceState({},'',adminPath('/invitations?invitation=')+id+(edit?'&mode=edit':''));
            setEditSections(false);
        });
    }

    function create() {
        void run(async () => {
            const { data } = await read<{ data: Choice[] }>(endpoint + '/choices');
            setResponses(undefined);
            setEditor({ mode: 'new', choices: data });history.replaceState({},'',adminPath('/invitations?new=1'));
            setEditSections(false);
        });
    }

    function save(content: InvitationContent, selectedVersion?: number, musicEnabled?: boolean,photos?:InvitationPhotoFiles) {
        if (!editor || editor.mode === 'view') return;
        const editing = editor.mode === 'edit';
        const url = editing ? `${endpoint}/${editor.record.id}`
            : editor.lead ? `${base}/leads/${editor.lead.id}/invitations` : endpoint;
        void run(async () => {
            const body = editing ? { content, revision: editor.record.revision } : { content, template_version_id: selectedVersion, music_enabled: musicEnabled };
            const files=Object.values(photos??{}).flat();let result:{data:Invitation};
            if(files.length){const form=new FormData();form.append('content',JSON.stringify(content));if(editing){form.append('_method','PUT');form.append('revision',String(editor.record.revision))}else{form.append('template_version_id',String(selectedVersion));form.append('music_enabled',musicEnabled?'1':'0')}for(const [slot,items] of Object.entries(photos??{}))items.forEach((file,index)=>form.append(`photos[${slot}][${index}]`,file));result=await upload<{data:Invitation}>(url,form)}else result=await write<{data:Invitation}>(url,editing?'PUT':'POST',body);
            const {data}=result;history.replaceState({},'',adminPath('/invitations?invitation=')+data.id);
            setEditor({ mode: 'view', record: data });
            if (!editing) { setPage(1); setFilter(''); }
            setReload(value => value + 1);
            setNotice((editing ? 'Invitation saved.' : 'Draft created.')+(files.length?' Photos are processing and will appear when ready. If processing fails, retry from Media.':''));
        });
    }

    function changeState(record: Invitation) {
        void run(async () => {
            const status = record.status === 'published' ? 'disabled' : 'published';
            const { data } = await write<{ data: Invitation }>(`${endpoint}/${record.id}/state`, 'PUT', {
                status, revision: record.revision,
            });
            setEditor({ mode: 'view', record: data });
            setReload(value => value + 1);
            setNotice(status === 'published' ? 'Invitation is available to guests.' : 'Invitation disabled.');
        });
    }

    function duplicate(record: Invitation) {
        void run(async () => {
            const { data } = await write<{ data: Invitation }>(`${endpoint}/${record.id}/duplicate`, 'POST');
            setResponses(undefined);
            setEditor({ mode: 'view', record: data });
            setPage(1);
            setFilter('');
            setReload(value => value + 1);
            setNotice('Draft copy created.');
        });
    }

    function showResponses(id: number, responsePage: number) {
        void run(async () => {
            setResponses(await read<Page<Rsvp>>(`${endpoint}/${id}/responses?page=${responsePage}`));
        });
    }

    async function remove(id:number){if(!confirm('Permanently delete this invitation and its RSVP responses? Its public link will stop working. This cannot be undone.'))return;await run(async()=>{const record=(await read<{data:Invitation}>(endpoint+'/'+id)).data;await write(endpoint+'/'+id,'DELETE',{revision:record.revision});close();setReload(value=>value+1);setNotice('Invitation deleted. Unshared media is queued for cleanup.');});}

    function close() {
        setEditor(undefined);history.replaceState({},'',adminPath('/invitations'));
        setResponses(undefined);
        setError('');
        setEditSections(false);
    }

    const view = editor?.mode === 'view' ? editor.record : undefined;
    const lead = editor?.mode === 'new' ? editor.lead : undefined;

    return <>
        {error && <p className="message error" role="alert">{error}</p>}
        {notice && <p className="message success" role="status">{notice}</p>}
        {!editor&&<section className="panel">
            <div className="section-header">
                <div className="lead-filter">
                    <label htmlFor="invitation-filter">Filter by status</label>
                    <select id="invitation-filter" value={filter} onChange={event => { setFilter(event.target.value); setPage(1); }}>
                        <option value="">All statuses</option>
                        {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                </div>
                {can('invitations.create')&&<button className="primary" type="button" disabled={busy} onClick={create}>New invitation</button>}
            </div>
            {loading && <p className="lead-state" role="status">Loading invitations…</p>}
            {listError && <p className="message error lead-state" role="alert">{listError}</p>}
            {!loading && !listError && list && (list.data.length === 0
                ? <p className="lead-state muted">No invitations in this view.</p>
                : <div className="table-scroll"><table aria-label="Invitations">
                    <thead><tr><th scope="col">Invitation reference</th><th scope="col">Lead reference</th><th scope="col">Couple</th><th scope="col">Category</th><th scope="col">Event date</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
                    <tbody>{list.data.map(row => <tr key={row.id}>
                        <td>{row.reference}</td>
                        <td>{row.lead_reference && can('leads.view') ? <a href={adminPath(`/leads?lead=${row.lead_id}`)}>{row.lead_reference}</a> : row.lead_reference ?? '—'}</td>
                        <th scope="row"><button type="button" className="link-button" disabled={busy} onClick={() => open(row.id)}>{row.bride} &amp; {row.groom}</button></th>
                        <td>{row.occasion}</td><td>{row.wedding_date}</td><td>{row.expired?'Expired':statuses[row.status]}</td><td><div className="form-actions"><button type="button" className="secondary" onClick={()=>open(row.id)}>View</button>{can('invitations.update')&&<button type="button" className="secondary" onClick={()=>open(row.id,true)}>Edit</button>}{can('invitations.publish')&&<button type="button" className="secondary" disabled={busy} onClick={()=>void run(async()=>{const record=(await read<{data:Invitation}>(endpoint+'/'+row.id)).data;await write(endpoint+'/'+row.id+'/state','PUT',{revision:record.revision,status:row.status==='disabled'?'published':'disabled'});setReload(value=>value+1)})}>{row.status==='disabled'?'Enable':'Disable'}</button>}{can('invitations.delete')&&<button type="button" className="secondary danger" disabled={busy} onClick={()=>void remove(row.id)}>Delete</button>}</div></td>
                    </tr>)}</tbody>
                </table></div>)}
            {list && !loading && <Pagination page={page} last={list.meta.last_page} change={setPage} />}
        </section>}

        {editor?.mode === 'new' && <section className="panel lead-state">
            <h2>{lead ? 'New invitation from lead' : 'New invitation'}</h2>
            {lead && <p className="muted">Lead {lead.reference} · {lead.name}</p>}
            <InvitationForm key={lead?.id ?? 'new'} creating canUpload={can('media.upload')&&can('media.manage')} busy={busy} choices={editor.choices}
                selectedVersion={editor.choices.find(choice => choice.id === lead?.template_id)?.versions[0]?.id}
                content={{ wedding_date: lead?.wedding_date, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' }}
                save={save} close={close} />
        </section>}
        {editor?.mode === 'edit' && <section className="panel lead-state">
            <h2>Edit invitation</h2><p>Changes are saved only when you finish the final step. Existing photos remain attached; new photos are added unless you replace the social image.</p>
            <InvitationForm key={editor.record.revision} creating={false} savedOccasion={editor.record.occasion} savedRendererKey={editor.record.template_version.renderer_key} savedExclusions={editor.record.template_version.defaults?.excluded_features} canUpload={can('media.upload')&&can('media.manage')} busy={busy} choices={[]} content={editor.record.content} save={save}
                close={() => setEditor({ mode: 'view', record: editor.record })} />
        </section>}
        {view && <section className="panel lead-state">
            <h2>{view.content.bride} &amp; {view.content.groom}</h2>
            <p>Invitation reference <strong>{view.reference}</strong></p>
            {view.lead_reference && <p>Lead reference {can('leads.view') ? <a href={adminPath(`/leads?lead=${view.lead_id}`)}>{view.lead_reference}</a> : view.lead_reference}</p>}
            <p>{statuses[view.status]} · {view.template_version.renderer_key}</p>{view.expires_at&&<p>Guest access expires: {new Date(view.expires_at).toLocaleString()} (your browser time zone). Legal holds do not extend guest access.</p>}
            {view.status === 'published' && <label>Public invitation link<input readOnly value={view.public_url} onFocus={event => event.target.select()} /></label>}
            {view.response_url && <label>Customer RSVP response link<input readOnly value={view.response_url} onFocus={event=>event.target.select()}/><button type="button" className="secondary" onClick={()=>void run(async()=>{await navigator.clipboard.writeText(view.response_url!);setNotice('Customer response link copied.')})}>Copy customer response link</button></label>}
            <div className="form-actions lead-state">
                <a className="secondary" href={view.preview_url} target="_blank" rel="noreferrer">Preview invitation</a>
                {view.status === 'published' && <button type="button" className="secondary" disabled={busy} onClick={() => void run(async () => {
                    await navigator.clipboard.writeText(view.public_url);
                    setNotice('Invitation link copied.');
                })}>Copy link</button>}
                {can('invitations.publish')&&<button type="button" className="primary" disabled={busy} onClick={() => changeState(view)}>
                    {view.status === 'published' ? 'Disable' : view.status === 'draft' ? 'Publish' : 'Re-enable'}
                </button>}
                {can('invitations.update')&&<button type="button" className="secondary" disabled={busy} onClick={() => {setEditor({ mode: 'edit', record: view });history.replaceState({},'',adminPath('/invitations?invitation=')+view.id+'&mode=edit')}}>Edit invitation</button>}
                <button type="button" className="secondary" disabled={busy} onClick={() => {
                    setNotice(''); setEditSections(open => !open);
                }}>Edit sections</button>
                <button type="button" className="secondary" disabled={busy} onClick={() => duplicate(view)}>Duplicate</button>
                <button type="button" className="secondary" disabled={busy} onClick={() => showResponses(view.id, 1)}>RSVP responses</button>
                {can('invitations.delete')&&<button type="button" className="secondary danger" disabled={busy} onClick={()=>void remove(view.id)}>Delete invitation</button>}<button type="button" className="secondary" onClick={close}>Close</button>
            </div>
            <PrayerHeadings<Invitation> key={view.id+':'+view.revision} id={view.id} revision={view.revision} sections={view.content.sections??[]} onSaved={record=>{setEditor({mode:'view',record});setEditSections(false);setNotice('Prayer headings saved.');}}/>
            {responses && <div className="lead-state">
                <h3>Guest responses</h3>
                {responses.data.length === 0 ? <p className="muted">No responses yet.</p> : <div className="table-scroll"><table aria-label="RSVP responses">
                    <thead><tr><th scope="col">Guest</th><th scope="col">Attendance</th><th scope="col">Guests</th><th scope="col">Message</th></tr></thead>
                    <tbody>{responses.data.map(item => <tr key={item.id}>
                        <th scope="row">{item.guest_name}</th><td>{item.attending ? 'Attending' : 'Declined'}</td>
                        <td>{item.guest_count}</td><td>{item.message ?? '—'}</td>
                    </tr>)}</tbody>
                </table></div>}
                <Pagination page={responses.meta.page} last={responses.meta.last_page} change={next => showResponses(view.id, next)} />
            </div>}
            <section className="lead-state" aria-label="Invitation music settings"><h3>Invitation music</h3><FeatureSettings key={view.id} scope="invitation" ownerId={view.id} featureKeys={['music']} /><p className="muted">Choose Enable or Disable for this invitation. Attach your audio track under Invitation media → Music.</p></section>
            <details className="lead-state" onToggle={event => setShowFeatures(event.currentTarget.open)}>
                <summary>Other invitation feature overrides</summary>
                {showFeatures && <FeatureSettings key={view.id} scope="invitation" ownerId={view.id} excludeKeys={['music']} />}
            </details>
            <details className="lead-state" onToggle={event => setShowMedia(event.currentTarget.open)}>
                <summary>Invitation media</summary>
                {showMedia && <MediaAttachmentsEditor key={view.id} owner="invitation" id={view.id} onRevision={revision => {
                    setEditor(current => current?.mode === 'view' && current.record.id === view.id
                        ? { ...current, record: { ...current.record, revision } }
                        : current);
                }} />}
            </details>
        </section>}
        {view && editSections && <SectionEditor<Invitation> key={view.id} timezone={view.content.timezone??undefined} invitationId={view.id} revision={view.revision}
            stored={view.content.sections ?? []} close={() => setEditSections(false)} onSaved={record => {
                setEditor({ mode: 'view', record });
                setEditSections(false);
                setNotice('Invitation sections saved.');
            }} />}
    </>;
}
