import { adminPath } from './adminPath';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { errorMessage, read, write } from './api';

const endpoint = '/api/v1/admin/leads';
const statuses = { new: 'New', contacted: 'Contacted', converted: 'Converted', closed: 'Closed' } as const;
const sources = { website: 'Website', whatsapp: 'WhatsApp', instagram: 'Instagram', friends_relatives: 'Friends & relatives', other: 'Other' } as const;
const paymentStatuses = { not_paid: 'Not paid', advance_paid: 'Advance paid', fully_paid: 'Fully paid' } as const;
type PaymentStatus = keyof typeof paymentStatuses;
type Source = keyof typeof sources;
type Status = keyof typeof statuses;
type Row = { id: number; reference: string; payment_status: PaymentStatus; name: string; status: Status; source: Source | null; wedding_date: string | null };
type Lead = Row & {
    mobile: string | null;
    whatsapp: string | null;
    email: string | null;
    interested_template: string | null;
    card_design_id?:number|null;
    template_id: number | null;
    invitations: {id:number; reference:string; status:'draft'|'published'|'disabled'; bride:string; groom:string}[];
    message: string | null;
    source_details: string | null;
    revision: number;
};
type Result = { data: Row[]; meta: { page: number; last_page: number; total: number } };
type Editor = { mode: 'create' } | { mode: 'view' | 'edit' | 'delete'; lead: Lead };
type TemplateChoice = { id: number; name: string };

export default function Leads({can}:{can:(permission:string)=>boolean}) {
    const [source, setSource] = useState<Source | ''>('');
    const [paymentFilter, setPaymentFilter] = useState('');
    const [filter, setFilter] = useState('');
    const [page, setPage] = useState(1);
    const [reload, setReload] = useState(0);
    const [result, setResult] = useState<Result>();
    const [loading, setLoading] = useState(true);
    const [editor, setEditor] = useState<Editor>();
    const [busy, setBusy] = useState(false);
    const [listError, setListError] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [choices, setChoices] = useState<TemplateChoice[]>([]);
    const [choicesUnavailable, setChoicesUnavailable] = useState(false);
    const editorHeading = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        let active = true;
        const query = new URLSearchParams({ page: String(page) });
        if (filter) query.set('status', filter);
        if (paymentFilter) query.set('payment_status', paymentFilter);
        setLoading(true);
        setListError('');
        void read<Result>(`${endpoint}?${query}`).then(response => {
            if (!active) return;
            if (response.meta.last_page < page) {
                setPage(response.meta.last_page);
            } else {
                setResult(response);
                setLoading(false);
            }
        }).catch(failure => {
            if (!active) return;
            setListError(errorMessage(failure));
            setLoading(false);
        });
        return () => { active = false; };
    }, [page, filter, paymentFilter, reload]);

    useEffect(() => {
        editorHeading.current?.focus();
    }, [editor]);

    useEffect(() => {
        let active = true;
        void read<{ data: TemplateChoice[] }>('/api/v1/admin/templates/choices')
            .then(result => { if (active) setChoices(result.data); })
            .catch(() => { if (active) setChoicesUnavailable(true); });
        return () => { active = false; };
    }, []);

    async function run(action: () => Promise<void>) {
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

    function open(id: number) {
        void run(async () => {
            const { data } = await read<{ data: Lead }>(`${endpoint}/${id}`);
            setEditor({ mode: 'view', lead: data });
        });
    }

    useEffect(() => {
        const id = new URLSearchParams(location.search).get('lead');
        if (id && /^[1-9][0-9]{0,17}$/.test(id)) open(Number(id));
    }, []);

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const fields: Record<string, FormDataEntryValue | number | null> = Object.fromEntries(new FormData(event.currentTarget));
        if ('template_id' in fields) fields.template_id = fields.template_id ? Number(fields.template_id) : null;
        const existing = editor?.mode === 'edit' ? editor.lead : null;
        void run(async () => {
            if (existing) {
                await write(`${endpoint}/${existing.id}`, 'PUT', { ...fields, revision: existing.revision });
            } else {
                await write(endpoint, 'POST', fields);
                setFilter('');
                setPaymentFilter('');
                setPage(1);
            }
            setEditor(undefined);
            setReload(value => value + 1);
            setNotice('Lead saved.');
        });
    }

    function savePayment(event: FormEvent<HTMLFormElement>, lead: Lead) {
        event.preventDefault();
        const paymentStatus = new FormData(event.currentTarget).get('payment_status');
        void run(async () => {
            await write(`${endpoint}/${lead.id}/payment`, 'PATCH', { payment_status: paymentStatus, revision: lead.revision });
            const { data } = await read<{ data: Lead }>(`${endpoint}/${lead.id}`);
            setEditor({ mode: 'view', lead: data });
            setReload(value => value + 1);
            setNotice('Payment status saved.');
        });
    }

    function remove(lead: Lead) {
        void run(async () => {
            await write(`${endpoint}/${lead.id}`, 'DELETE', { revision: lead.revision });
            setEditor(undefined);
            setReload(value => value + 1);
            setNotice('Lead deleted.');
        });
    }

    const detail = editor && 'lead' in editor ? editor.lead : undefined;

    return <>
        {error && <p className="message error" role="alert">{error}</p>}
        {notice && <p className="message success" role="status">{notice}</p>}
        <section className="panel">
            <div className="section-header">
                <div className="lead-filter">
                    <label htmlFor="lead-filter">Lead status</label>
                    <select id="lead-filter" value={filter} onChange={event => { setFilter(event.target.value); setPage(1); }}>
                        <option value="">All lead statuses</option>
                        {Object.entries(statuses).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
                    </select>
                </div>
                <label>Payment status
                    <select value={paymentFilter} onChange={event => { setPaymentFilter(event.target.value); setPage(1); }}>
                        <option value="">All payment statuses</option>
                        {Object.entries(paymentStatuses).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
                    </select>
                </label>
                <button className="primary" type="button" disabled={busy} onClick={() => { setError(''); setNotice(''); setSource(''); setEditor({ mode: 'create' }); }}>Add lead</button>
            </div>
            {loading && <p className="lead-state" role="status">Loading leadsâ€¦</p>}
            {listError && <p className="message error lead-state" role="alert">{listError}</p>}
            {!loading && !listError && result?.data.length === 0 && <p className="muted lead-state">No leads match this view.</p>}
            {!loading && !listError && result && result.data.length > 0 && <>
                <div className="table-scroll">
                    <table aria-label="Leads"><thead><tr><th scope="col">Reference</th><th scope="col">Name</th><th scope="col">Wedding date</th><th scope="col">Source</th><th scope="col">Lead status</th><th scope="col">Payment status</th></tr></thead>
                        <tbody>{result.data.map(lead => <tr key={lead.id}>
                            <td>{lead.reference}</td>
                            <th scope="row"><button type="button" className="link-button" disabled={busy} onClick={() => open(lead.id)}>{lead.name}</button></th>
                            <td>{lead.wedding_date ?? 'â€”'}</td>
                            <td>{lead.source ? sources[lead.source] : 'Unspecified'}</td>
                            <td>{statuses[lead.status]}</td>
                            <td>{paymentStatuses[lead.payment_status]}</td>
                        </tr>)}</tbody>
                    </table>
                </div>
                <div className="lead-pagination">
                    <button type="button" className="secondary" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button>
                    <span>Page {page} of {result.meta.last_page}</span>
                    <button type="button" className="secondary" disabled={page >= result.meta.last_page} onClick={() => setPage(value => value + 1)}>Next</button>
                </div>
            </>}
        </section>

        {(editor?.mode === 'create' || editor?.mode === 'edit') && <section className="panel form-panel">
            <h2 ref={editorHeading} tabIndex={-1}>{detail ? 'Edit lead' : 'Add lead'}</h2>
            <form noValidate key={detail?.id ?? 'new'} onSubmit={save}>
                <fieldset disabled={busy}>
                    <label>Name<input name="name" data-required="true" maxLength={160} defaultValue={detail?.name} /></label>
                    <label>Lead source
                        <select name="source" value={source} onChange={event => setSource(event.target.value as Source | '')}>
                            <option value="">Unspecified</option>
                            {Object.entries(sources).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                        </select>
                    </label>
                    {source === 'other' && <label>Specify lead source
                        <input name="source_details" data-required="true" maxLength={160} defaultValue={detail?.source_details ?? ''} />
                    </label>}
                    <p className="muted">Enter a mobile number, WhatsApp number, or email address.</p>
                    <label>Mobile number<input name="mobile" type="tel" maxLength={24} defaultValue={detail?.mobile ?? ''} /></label>
                    <label>WhatsApp number<input name="whatsapp" type="tel" maxLength={24} defaultValue={detail?.whatsapp ?? ''} /></label>
                    <label>Email address<input name="email" type="email" maxLength={254} defaultValue={detail?.email ?? ''} /></label>
                    <label>Wedding date<input name="wedding_date" type="date" min="1900-01-01" max="9999-12-31" defaultValue={detail?.wedding_date ?? ''} /></label>
                    <label>Interested template<input name="interested_template" maxLength={160} defaultValue={detail?.interested_template ?? ''} /></label>
                    <div className="lead-filter">
                        <label htmlFor="lead-template">Linked catalog template</label>
                        <select id="lead-template" name="template_id" defaultValue={detail?.template_id ?? ''} disabled={choicesUnavailable}>
                            <option value="">No catalog template</option>
                            {detail?.template_id && !choices.some(choice => choice.id === detail.template_id) &&
                                <option value={detail.template_id}>Previously linked template</option>}
                            {choices.map(choice => <option key={choice.id} value={choice.id}>{choice.name}</option>)}
                        </select>
                        {choicesUnavailable && <p className="muted">Catalog choices unavailable.</p>}
                    </div>
                    <label>Message<textarea name="message" rows={4} maxLength={4000} defaultValue={detail?.message ?? ''} /></label>
                    <div className="lead-filter">
                        <label htmlFor="lead-status">Lead status</label>
                        <select id="lead-status" name="status" defaultValue={detail?.status ?? 'new'}>
                            <option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option>
                        </select>
                    </div>
                    <label>Payment status
                        <select name="payment_status" defaultValue={detail?.payment_status ?? 'not_paid'}>
                            {Object.entries(paymentStatuses).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
                        </select>
                    </label>
                    <div className="form-actions"><button className="primary" type="submit">Save lead</button>
                        <button className="secondary" type="button" onClick={() => { setError(''); setEditor(undefined); }}>Cancel</button></div>
                </fieldset>
            </form>
        </section>}

        {editor?.mode === 'view' && <section className="panel form-panel">
            <h2 ref={editorHeading} tabIndex={-1}>{editor.lead.name}</h2>
            <dl className="lead-details">
                {Object.entries({
                    Reference: editor.lead.reference,
                    'Lead status': statuses[editor.lead.status],
                    'Payment status': paymentStatuses[editor.lead.payment_status], 'Mobile number': editor.lead.mobile, 'WhatsApp number': editor.lead.whatsapp,
                    'Email address': editor.lead.email, 'Wedding date': editor.lead.wedding_date,
                    'Interested template': editor.lead.interested_template,
                    'Linked catalog template': editor.lead.template_id
                        ? choices.find(choice => choice.id === editor.lead.template_id)?.name ?? 'Previously linked template'
                        : null,
                    Source: editor.lead.source ? sources[editor.lead.source] : 'Unspecified',
                    ...(editor.lead.source === 'other' ? { 'Source details': editor.lead.source_details } : {}),
                    Message: editor.lead.message,
                }).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? 'â€”'}</dd></div>)}
            </dl>
            {editor.lead.status === 'converted' && <form className="lead-state" noValidate onSubmit={event => savePayment(event, editor.lead)}>
                <fieldset disabled={busy}>
                    <label>Update payment status
                        <select name="payment_status" key={editor.lead.revision} defaultValue={editor.lead.payment_status}>
                            {Object.entries(paymentStatuses).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
                        </select>
                    </label>
                    <div className="form-actions"><button type="submit" className="secondary">Save payment status</button></div>
                </fieldset>
            </form>}
            <div className="form-actions">
                {editor.lead.status !== 'converted' && <>
                    <button className="primary" type="button" disabled={busy} onClick={() => { setSource(editor.lead.source ?? ''); setEditor({ mode: 'edit', lead: editor.lead }); }}>Edit lead</button>
                    <button className="secondary danger" type="button" disabled={busy} onClick={() => setEditor({ mode: 'delete', lead: editor.lead })}>Delete lead</button>
                </>}
                {can('leads.convert') && can('invitations.create') && can('invitations.view') &&
                    <a className="secondary" href={adminPath(`/invitations?lead=${editor.lead.id}`)}>Create website invitation</a>}
                {editor.lead.card_design_id && can('cards.create') &&
                    <a href={adminPath(`/cards?design=${editor.lead.card_design_id}`)}>Create invitation card</a>}
                <button className="secondary" type="button" onClick={() => setEditor(undefined)}>Close</button>
            </div>
            {can('invitations.view') && <section className="lead-state">
                <h3>Linked website invitations</h3>
                {editor.lead.invitations.length ? <ul>{editor.lead.invitations.map(invitation => <li key={invitation.id}>
                    <a href={adminPath(`/invitations?invitation=${invitation.id}`)}>{invitation.reference}</a>
                    {' · '}{invitation.bride} &amp; {invitation.groom}{' · '}{invitation.status}
                </li>)}</ul> : <p className="muted">No website invitations linked yet.</p>}
            </section>}
        </section>}

        {editor?.mode === 'delete' && <section className="panel form-panel">
            <h2 ref={editorHeading} tabIndex={-1}>Delete {editor.lead.name}?</h2>
            <p>This permanently removes the lead and its contact information.</p>
            <div className="form-actions">
                <button type="button" className="primary destructive" disabled={busy} onClick={() => remove(editor.lead)}>Confirm deletion</button>
                <button type="button" className="secondary" disabled={busy} onClick={() => { setError(''); setEditor({ mode: 'view', lead: editor.lead }); }}>Cancel</button>
            </div>
        </section>}
    </>;
}
