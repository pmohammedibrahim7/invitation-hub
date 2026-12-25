import TemplatePrice from '../TemplatePrice';
import { adminPath, adminRecordRoute } from './adminPath';
import { useEffect, useState, type FormEvent } from 'react';
import { type InvitationRenderData } from '../invitations/templates/renderer';
import TemplateTable,{TemplateThumb,type TemplateRow} from './TemplateTable';
import {ArrowLeft,Eye,Pencil,Smartphone,Monitor,Plus} from 'lucide-react';
import FeatureSettings from './FeatureSettings';
import MediaAttachmentsEditor from './MediaAttachmentsEditor';
import { errorMessage, read, write } from './api';

type Category = { id: number; name: string; slug: string };
type Version = {
    id: number; version: number; renderer_key: string; published_at: string;
    defaults: { theme?: { accent?: string } };
    preview_data?: InvitationRenderData;
};
type Template = TemplateRow;
type Renderer = { key: string; name: string };
const base = '/api/v1/admin';

export default function Templates({pathname,can}:{pathname:string;can:(key:string)=>boolean}) {
    const {mode, id} = adminRecordRoute(pathname, 'templates');
    const maySave = mode === 'new' ? can('templates.create') : can('templates.update');
    const [phone,setPhone]=useState(false);
    const [selectedCategory,setSelectedCategory]=useState('');
    useEffect(()=>{if(mode==='new'){setTemplate('new');return}if(!id)return;let active=true;setError('');void Promise.all([read<{data:Template}>(`${base}/templates/${id}`),read<{data:Version[]}>(`${base}/templates/${id}/versions`),read<{data:Renderer[]}>(base+'/templates/renderers')]).then(([item,history,registry])=>{if(active){setTemplate(item.data);setSelectedCategory(String(item.data.category_id));setVersions(history.data);setRenderers(registry.data);setPreview(mode==='view'?history.data[0]:undefined)}}).catch(e=>{if(active)setError(errorMessage(e))});return()=>{active=false}},[id,mode]);

    const [categories, setCategories] = useState<Category[]>([]);
    const [reload, setReload] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [template, setTemplate] = useState<Template | 'new'>();
    const [versions, setVersions] = useState<Version[]>([]);
    const [renderers, setRenderers] = useState<Renderer[]>([]);
    const [preview, setPreview] = useState<Version>();
    const [showFeatures, setShowFeatures] = useState(false);
    const [showMedia, setShowMedia] = useState(false);

    useEffect(()=>{
        if (mode === 'view') return;
        let active = true;
        void read<{data:Category[]}>(base+'/templates/categories')
            .then(result=>{if(active)setCategories(result.data)})
            .catch(e=>{if(active)setError(errorMessage(e))});
        return ()=>{active=false};
    },[mode]);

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

    async function loadVersions(id: number) {
        const [history, registry] = await Promise.all([
            read<{ data: Version[] }>(`${base}/templates/${id}/versions`),
            read<{ data: Renderer[] }>(base + '/templates/renderers'),
        ]);
        setVersions(history.data);
        setRenderers(registry.data);
    }

    function saveTemplate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!maySave) return;
        const form = new FormData(event.currentTarget);
        const id = typeof template === 'object' ? template.id : null;
        const data = {
            name: form.get('name'),
            category_id: Number(form.get('category_id')),
            featured_order: form.get('featured_order') === '' ? null : Number(form.get('featured_order')),
            showcase_url: form.get('showcase_url') || null,
            price_text: String(form.get('price_text') ?? '').trim() || null,
            list_price: form.get('list_price') || null,
            ...(id ? { active: form.get('active') === 'on' } : { slug: form.get('slug') }),
        };
        void run(async () => {
            const { data: saved } = await write<{ data: Template }>(`${base}/templates${id ? `/${id}` : ''}`, id ? 'PUT' : 'POST', data);
            if (!id) {
                setVersions([]);
                setRenderers([]);
            }
            setTemplate(saved);
            setReload(value => value + 1);
            setNotice('Template saved.');
            if (!id) { history.pushState({},'',adminPath(`/templates/${saved.id}/edit`));window.dispatchEvent(new PopStateEvent('popstate')); }
        });
    }

    function publish(event: FormEvent<HTMLFormElement>, id: number) {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        void run(async () => {
            await write(`${base}/templates/${id}/versions`, 'POST', data);
            setReload(value => value + 1);
            await loadVersions(id);
            setNotice('Version published.');
        });
    }

    const record = typeof template === 'object' ? template : undefined;

    if(mode==='view')return <>{error&&<p role="alert" className="message error">{error}</p>}<div className="catalog-detail-nav"><a href={adminPath('/templates')}><ArrowLeft size={15}/>Back to templates</a>{record&&maySave&&<a className="primary" href={adminPath('/templates/')+record.id+'/edit'}><Pencil size={15}/>Edit template</a>}</div>{record?<><section className="panel template-overview"><TemplateThumb item={record}/><div><span className="admin-eyebrow">{record.category.name}</span><h2>{record.name}</h2><p>/{record.slug}</p></div><div><span className={'catalog-badge '+(record.active?'is-active':'')}>{record.active?'Enabled':'Disabled'}</span><TemplatePrice price={record.price_display} listPrice={record.list_price_display}/></div></section><section className="panel template-preview-panel"><div className="section-header"><div><h2>Invitation preview</h2><p className="muted">Sample wedding details · opens inside your studio</p></div><div className="form-actions"><label>Version<select aria-label="Preview version" value={preview?.id??''} onChange={e=>setPreview(versions.find(v=>v.id===Number(e.target.value)))}>{versions.map(v=><option value={v.id} key={v.id}>Version {v.version} · {v.renderer_key}</option>)}</select></label><button className="secondary" aria-pressed={phone} onClick={()=>setPhone(v=>!v)}>{phone?<Monitor size={15}/>:<Smartphone size={15}/>}{phone?'Desktop':'Phone'}</button></div></div>{preview?<div className={'admin-preview-stage '+(phone?'is-phone':'')}><iframe key={preview.id} src={adminPath('/templates/')+record.id+'/preview?version='+preview.id} title={record.name+' invitation preview'}/></div>:<p className="catalog-state">This template has no published version. Open Edit to publish one.</p>}</section></>:!error&&<p role="status">Loading template…</p>}</>;

    return <>
        {error && <p className="message error" role="alert">{error}</p>}
        {notice && <p className="message success" role="status">{notice}</p>}
        {mode==='list'&&<><div className="catalog-heading"><div><h2>Your design collection</h2><p>Find a design, preview it, or manage its details.</p></div><div className="form-actions">{can('categories.view')&&<a className="secondary" href={adminPath('/categories')}>Manage categories</a>}{can('templates.create')&&<a className="primary" href={adminPath('/templates/new')}><Plus size={15}/>Add template</a>}</div></div><TemplateTable can={can} categories={categories} reload={reload}/></>}
        {mode!=='list'&&!template&&!error&&<p role="status">Loading template…</p>}
        {mode!=='list'&&<div className="catalog-detail-nav"><a href={adminPath('/templates')}><ArrowLeft size={15}/>Back to templates</a>{record&&<a className="secondary" href={adminPath('/templates/')+record.id+(mode==='edit'?'':'/edit')}>{mode==='edit'?<Eye size={15}/>:<Pencil size={15}/>}{mode==='edit'?'View template':'Edit template'}</a>}</div>}

        {mode!=='list'&&template && <section className="panel form-panel">
            <h2>{record ? 'Edit template' : 'Add template'}</h2>
            {record&&<div className="template-edit-cover"><TemplateThumb item={record}/><p>Manage the thumbnail and preview image in Template artwork below.</p></div>}
            {!maySave&&<p className="muted">Your role has read-only access to this form.</p>}
            <form noValidate key={record?.id ?? 'new'} onSubmit={saveTemplate}><fieldset disabled={busy||!maySave}>
                <label>Template name<input name="name" data-required="true" maxLength={160} defaultValue={record?.name} /></label>
                {record ? <p>Slug <code>{record.slug}</code></p> : <label>Template slug<input name="slug" data-required="true" maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" /></label>}
                <div className="lead-filter">
                    <label htmlFor="template-category">Category</label>
                    <select id="template-category" name="category_id" data-required="true" value={selectedCategory} onChange={e=>setSelectedCategory(e.target.value)}>
                        <option value="">Choose a category</option>
                        {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                </div>
                <label>Featured order<input name="featured_order" type="number" min={0} max={2147483647} defaultValue={record?.featured_order ?? ''} /></label>
                <div className="template-price-fields">
                    <label>List price (₹)<input name="list_price" type="number" min={1} max={99999999} step={1} defaultValue={record?.list_price ?? ''} placeholder={record?.list_price_display ?? 'Automatic'}/></label>
                    <label>Final price (₹)<input name="price_text" inputMode="numeric" maxLength={80} defaultValue={record?.price_text ?? ''} placeholder="599" /></label>
                </div>
                <p className="muted">Final prices must be at least ₹599. Blank prices default to ₹599. Add a list price only when you want to show a higher comparison price.</p>
                <label>External showcase URL (optional)<input name="showcase_url" type="url" placeholder="https://" maxLength={2048} defaultValue={record?.showcase_url ?? ''} /></label>
                <p className="muted">Leave blank to use the built-in invitation demo. No separate website or deployment is needed.</p>
                <p className="muted">Adding a URL lists this enabled design on the public homepage. Use a demo or an invitation approved for public display.</p>
                {record && <label className="check">
                    <input type="checkbox" name="active" defaultChecked={record.active} disabled={versions.length === 0} /> Enabled in catalog
                </label>}
                <div className="form-actions"><button className="primary" type="submit">Save template</button>
                    <a className="secondary" href={adminPath('/templates')}>Back to templates</a></div>
            </fieldset></form>
        </section>}

        {mode==='edit'&&record && <section className="panel lead-state">
            <h2>Published versions</h2>
            {versions.length === 0 ? <p className="muted">Publish a version to preview and enable this template.</p> : <ul>
                {versions.map(version => <li key={version.id}>
                    <button className="link-button" type="button" onClick={() => setPreview(version)}>
                        Preview version {version.version}
                    </button> <code>{version.renderer_key}</code>
                </li>)}
            </ul>}
            {preview && <div>
                <div className="section-header"><p>Version {preview.version} preview with sample wedding details</p>
                    <button type="button" className="secondary" onClick={() => setPreview(undefined)}>Close preview</button></div>
                <div className="admin-preview-stage"><iframe src={adminPath('/templates/')+record.id+'/preview?version='+preview.id} title={record.name+' version '+preview.version+' preview'}/></div>
            </div>}
            {renderers.length === 0 ? <p className="muted">No unpublished renderers are available in this deployment.</p> : <form noValidate onSubmit={event => publish(event, record.id)}><fieldset disabled={busy}>
                <div className="lead-filter">
                    <label htmlFor="catalog-renderer">Deployed renderer</label>
                    <select id="catalog-renderer" name="renderer_key" key={renderers.map(renderer => renderer.key).join(',')} data-required="true" defaultValue="">
                        <option value="">Choose a renderer</option>
                        {renderers.map(renderer => <option key={renderer.key} value={renderer.key}>{renderer.name}</option>)}
                    </select>
                </div>
                <div><button className="primary" type="submit">Publish version</button></div>
            </fieldset></form>}
        </section>}
        {mode==='edit'&&record && <section className="panel lead-state">
            <details onToggle={event => setShowFeatures(event.currentTarget.open)}>
                <summary>Template feature overrides</summary>
                {showFeatures && <FeatureSettings key={record.id} scope="template" ownerId={record.id} />}
            </details>
        </section>}
        {mode==='edit'&&record && <section className="panel lead-state">
            <details onToggle={event => setShowMedia(event.currentTarget.open)}>
                <summary>Template artwork</summary>
                {showMedia && <MediaAttachmentsEditor key={record.id} owner="template" id={record.id} />}
            </details>
        </section>}
    </>;
}
