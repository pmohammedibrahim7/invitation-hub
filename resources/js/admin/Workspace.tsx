import { adminPath, adminRecordRoute } from './adminPath';
import AdminBrand from './AdminBrand';
import { lazy, Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, errorMessage, read, write } from './api';
import {LayoutDashboard,MessageSquare,Layers,Mail,SlidersHorizontal,Image,Globe,UserRound,Shield,KeyRound,ArrowUpRight,Plus,Flower2,Menu,X,ExternalLink,LogOut,CheckCircle2} from 'lucide-react';

type RecordItem = { id: number; name: string; key: string };
type Role = RecordItem & { permission_ids: number[] };
type Operator = { id: number; name: string; email: string; role_ids: number[] };
type Access = {can_manage_access: boolean; branding:{name:string;logo_url:string};effective_permissions:string[];system_permissions:string[]; operator: Operator; roles: Role[]; permissions: RecordItem[] };
type Page = 'Cards' | 'Analytics' | 'SEO' | 'Configuration' | 'Business' | 'Privacy' | 'Maintenance' | 'Audit' | 'Categories' | 'Testimonials' | 'Website' | 'Dashboard' | 'Leads' | 'Templates' | 'Invitations' | 'Features' | 'Media' | 'Users' | 'Roles' | 'Permissions';
const CardStudio=lazy(()=>import('../cards/CardStudio'));
const Analytics=lazy(()=>import('./Analytics'));
const SeoConfiguration=lazy(()=>import('./SeoConfiguration'));
const Configuration=lazy(()=>import('./Configuration'));
const Audit=lazy(()=>import('./Audit'));
const Categories=lazy(()=>import('./Categories'));
const Testimonials=lazy(()=>import('./Testimonials'));
const PrivacyAdmin = lazy(() => import('./PrivacyAdmin'));
const WebsiteSettings = lazy(() => import('./WebsiteSettings'));
const Leads = lazy(() => import('./Leads'));
const Templates = lazy(() => import('./Templates'));
const Invitations = lazy(() => import('./Invitations'));
const FeatureSettings = lazy(() => import('./FeatureSettings'));
const MediaLibrary = lazy(() => import('./MediaLibrary'));

const pages: ReadonlyArray<{ title: Page; path: string; description: string }> = [
    { title: 'Dashboard', path: adminPath(), description: 'Track invitations, templates, and inquiries.' },
    { title: 'Leads', path: adminPath('/leads'), description: 'Manage inquiries and track customer follow-up.' },
    { title: 'Categories', path: adminPath('/categories'), description: 'Rename categories and control their public visibility.' },
    { title: 'Templates', path: adminPath('/templates'), description: 'Manage categories, templates, and published versions.' },
    { title: 'Invitations', path: adminPath('/invitations'), description: 'Create and publish invitations, then manage guest responses.' },
    { title: 'Features', path: adminPath('/features'), description: 'Manage global availability. A global disable applies to every invitation.' },
    { title: 'Media', path: adminPath('/media'), description: 'Upload and manage photos, music, and videos.' },
    { title: 'Website', path: adminPath('/website'), description: 'Edit the public Designs dropdown, navigation, homepage and appearance.' },
    { title: 'Testimonials', path: adminPath('/testimonials'), description: 'Manage customer stories, star ratings and public visibility.' },
    { title:'Analytics',path:adminPath('/analytics'),description:'Explore consented public traffic, design interest and retained operational data.' },
    { title:'Configuration',path:adminPath('/settings'),description:'Manage business details, SEO, privacy and retention in separate settings pages.' },
    { title:'Business',path:adminPath('/settings/business'),description:'Public business identity and contact details.' },
    { title:'SEO',path:adminPath('/seo'),description:'Manage search metadata, social sharing, verification and public indexing.' },
    { title:'Privacy',path:adminPath('/settings/privacy'),description:'Policies, grievance contact and privacy requests.' },
    { title:'Maintenance',path:adminPath('/settings/maintenance'),description:'Retention settings and secure server cron setup.' },
    { title:'Audit',path:adminPath('/audit'),description:'Review protected administrative change metadata.' },
    { title: 'Users', path: adminPath('/users'), description: 'Manage the operator profile and assigned roles.' },
    { title: 'Roles', path: adminPath('/roles'), description: 'Group permissions and assign roles from Users.' },
    { title: 'Permissions', path: adminPath('/permissions'), description: 'Manage permission definitions and keys.' },
    {title:'Cards',path:adminPath('/cards'),description:'Customise private invitation cards and export images, PDF and GIF.'},
];

const pagePermissions:Record<Page,string>={Cards:'cards.view',Dashboard:'dashboard.view',Leads:'leads.view',Categories:'categories.view',Templates:'templates.view',Invitations:'invitations.view',Features:'features.view',Media:'media.view',Website:'settings.manage',Testimonials:'testimonials.view',Analytics:'analytics.view',Configuration:'admin.access',Business:'business.view',SEO:'seo.view',Privacy:'privacy.view',Maintenance:'maintenance.view',Audit:'audit.view',Users:'access.view',Roles:'access.view',Permissions:'access.view'};
const configurationPages: Page[] = ['Configuration', 'Business', 'SEO', 'Privacy', 'Maintenance'];
const sidebarGroups = [
    {label: 'Overview', links: [['Dashboard', LayoutDashboard], ['Analytics', LayoutDashboard]]},
    {label: 'Invitations & catalog', links: [['Invitations', Mail], ['Leads', MessageSquare], ['Templates', Layers], ['Categories', Layers], ['Cards', Layers], ['Media', Image]]},
    {label: 'Public site', links: [['Website', Globe], ['Testimonials', MessageSquare], ['SEO', Globe]]},
    {label: 'Studio settings', links: [['Configuration', SlidersHorizontal], ['Features', SlidersHorizontal], ['Business', Globe], ['Privacy', Shield], ['Maintenance', SlidersHorizontal]]},
    {label: 'Access & security', links: [['Users', UserRound], ['Roles', Shield], ['Permissions', KeyRound], ['Audit', Shield]]},
] as const;
const navigationLabels: Partial<Record<Page, string>> = {
    Website: 'Public website',
    Templates: 'Website templates',
    Cards: 'Invitation cards',
    Business: 'Business & branding',
    SEO: 'SEO & sharing',
    Privacy: 'Privacy & policies',
};
const settingsOrder: Page[] = ['Configuration', 'Website', 'Business', 'SEO', 'Privacy', 'Maintenance'];
const metrics = [
    ['Total templates', 'Template management'],
    ['Total invitations', 'Invitation management'],
    ['Total leads', 'Lead management'],
    ['Active invitations', 'Invitation management'],
    ['New leads', 'Lead management'],
];

const endpoint = '/api/v1/admin';

function Selection({label,items,selected,protectedKey}:{label:string;items:RecordItem[];selected:number[];protectedKey?:string}){
 const [values,setValues]=useState(selected),[search,setSearch]=useState('');
 const filtered=items.filter(item=>(item.name+' '+item.key).toLowerCase().includes(search.toLowerCase()));
 const groups=filtered.reduce<Record<string,RecordItem[]>>((all,item)=>{const key=label==='Permissions'?item.key.split('.')[0]:'Roles';(all[key]??=[]).push(item);return all},Object.create(null));
 return <div className="permission-picker" role="group" aria-label={label}><span className="field-title">{label}</span>{label==='Permissions'&&<label>Find a permission<input type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label>}{Object.entries(groups).map(([group,entries])=><section className="permission-group" key={group}><header><strong>{group}</strong>{label==='Permissions'&&<><button type="button" className="link-button" onClick={()=>setValues([...new Set([...values,...(entries??[]).map(p=>p.id)])])}>Select group</button><button type="button" className="link-button" onClick={()=>setValues(values.filter(id=>!(entries??[]).some(p=>p.id===id)))}>Clear group</button></>}</header><div>{entries?.map(item=><label className="check" key={item.id}><input type="checkbox" name="selection" value={item.id} checked={values.includes(item.id)} disabled={item.key===protectedKey} onChange={e=>setValues(e.target.checked?[...values,item.id]:values.filter(id=>id!==item.id))}/><span>{item.name}{item.key===protectedKey&&' (protected)'}<small><code>{item.key}</code></small></span></label>)}</div></section>)}{!filtered.length&&<p>No matching permissions.</p>}</div>;
}

export default function Workspace() {
    const [pathname,setPathname]=useState(location.pathname+location.search);
    const [mobileNav,setMobileNav]=useState(false);
    const page = pages.find(entry => entry.path === pathname.split('?')[0] || (['Templates','Testimonials'].includes(entry.title)&&pathname.startsWith(entry.path+'/'))) ?? pages[0];
    const detailMode = page.title === 'Templates' || page.title === 'Testimonials'
        ? adminRecordRoute(pathname, page.title === 'Templates' ? 'templates' : 'testimonials').mode
        : 'list';
    const pageLabel = page.title === 'Website' ? 'Public website'
        : detailMode === 'list' ? page.title
        : page.title === 'Templates' ? {new:'Add template', edit:'Edit template', view:'View template'}[detailMode]
        : detailMode === 'new' ? 'Add testimonial' : 'Edit testimonial';
    const [access, setAccess] = useState<Access | null>(null);
    const can=(key:string)=>access?.effective_permissions.includes(key)??false;
    const visible=(entry:typeof pages[number])=>entry.title==='Configuration'?can('admin.access')&&['settings.manage','business.view','seo.view','privacy.view','maintenance.view'].some(can):can(pagePermissions[entry.title]);
    const settingsLinks=settingsOrder.flatMap(title=>pages.filter(entry=>entry.title===title&&visible(entry)));
    const [editor, setEditor] = useState<RecordItem | 'new' | null>(null);
    const [deletion, setDeletion] = useState<RecordItem | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [leadCounts, setLeadCounts] = useState<{ total: number; new: number } | null>(null);
    const [countsFailed, setCountsFailed] = useState(false);
    const [templateCount, setTemplateCount] = useState<number>();
    const [templateCountFailed, setTemplateCountFailed] = useState(false);
    const [invitationCounts, setInvitationCounts] = useState<{ total: number; active: number }>();
    const [invitationCountsFailed, setInvitationCountsFailed] = useState(false);

    useEffect(()=>{
        const pop=()=>{setPathname(location.pathname+location.search);setMobileNav(false);setEditor(null);setDeletion(null);setNotice('');setError('');window.scrollTo({top:0,behavior:'instant'})};
        const click=(event:MouseEvent)=>{if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;const a=(event.target as Element).closest<HTMLAnchorElement>('a[href]');if(!a||a.target||!a.closest('.shell'))return;const url=new URL(a.href);if(url.origin!==location.origin||!pages.some(p=>p.path===url.pathname||(['Templates','Testimonials'].includes(p.title)&&url.pathname.startsWith(p.path+'/'))))return;event.preventDefault();if(url.href!==location.href)history.pushState({},'',url.pathname+url.search+url.hash);pop()};
        document.addEventListener('click',click);window.addEventListener('popstate',pop);return()=>{document.removeEventListener('click',click);window.removeEventListener('popstate',pop)};
    },[]);
    useEffect(()=>{document.title=pageLabel+' · Invitation Hub Studio';document.querySelector<HTMLElement>('.page-header h1')?.focus({preventScroll:true})},[pageLabel]);

    const refresh = useCallback(async () => {
        try {
            const { data } = await read<{ data: Access }>(endpoint + '/access');
            setAccess(data);
        } catch (failure) {
            if (failure instanceof ApiError && failure.status === 401) location.replace(adminPath('/login'));
            throw failure;
        }
    }, []);

    useEffect(() => {
        void refresh().catch(failure => setError(errorMessage(failure)));
        const changed=()=>void refresh().catch(failure=>setError(errorMessage(failure)));
        window.addEventListener('studio-branding-changed',changed);window.addEventListener('studio-features-changed',changed);window.addEventListener('focus',changed);
        return()=>{window.removeEventListener('studio-branding-changed',changed);window.removeEventListener('studio-features-changed',changed);window.removeEventListener('focus',changed)};
    }, [refresh]);

    useEffect(() => {
        if (page.title === 'Dashboard' && access) {
            if(can('leads.view'))void read<{ data: { total: number; new: number } }>(endpoint + '/leads/counts')
                .then(result => setLeadCounts(result.data))
                .catch(() => setCountsFailed(true));
            if(can('templates.view'))void read<{ data: { total: number } }>(endpoint + '/templates/counts')
                .then(result => setTemplateCount(result.data.total))
                .catch(() => setTemplateCountFailed(true));
            if(can('invitations.view'))void read<{ data: { total: number; active: number } }>(endpoint + '/invitations/counts')
                .then(result => setInvitationCounts(result.data))
                .catch(() => setInvitationCountsFailed(true));
        }
    }, [page.title,access]);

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

    function save(event: FormEvent<HTMLFormElement>, path: string, method: string, body: (form: FormData) => object) {
        event.preventDefault();
        const element = event.currentTarget;
        const form = new FormData(element);
        const password = element.elements.namedItem('password') as HTMLInputElement;
        void run(async () => {
            password.value = '';
            await write(adminPath('/user/confirm-password'), 'POST', { password: form.get('password') });
            await write(endpoint + path, method, body(form));
            await refresh();
            setEditor(null);
            setDeletion(null);
            setNotice(method === 'DELETE' ? 'Deleted.' : 'Changes saved.');
        });
    }

    function signOut() {
        void run(async () => {
            await write(adminPath('/logout'), 'POST');
            location.assign(adminPath('/login'));
        });
    }

    const rolePage = page.title === 'Roles';
    const resource = rolePage ? 'roles' : 'permissions';
    const noun = rolePage ? 'role' : 'permission';
    const items = rolePage ? access?.roles : page.title === 'Permissions' ? access?.permissions : undefined;
    const editing = editor !== null && editor !== 'new' ? editor : null;
    const selectedPermissions = access?.roles.find(role => role.id === editing?.id)?.permission_ids ?? [];
    const passwordInput = <label>Confirm your password<input name="password" type="password" autoComplete="current-password" data-required="true" /></label>;

    return <div className="shell">
        <aside id="studio-sidebar" className={`sidebar ${mobileNav?'nav-open':''}`}>
            <a className="brand" href={adminPath()}><AdminBrand branding={access?.branding} mark={<Flower2 size={24}/>} caption="STUDIO WORKSPACE"/></a>
            <nav className="studio-navigation" aria-label="Administration">
                {sidebarGroups.map(({label,links}, index)=>{
                    const entries=links.flatMap(([title,Icon])=>pages.filter(entry=>entry.title===title&&visible(entry)).map(entry=>({entry,Icon})));
                    if(!entries.length)return null;
                    const heading='studio-nav-group-'+index;
                    return <div className="studio-nav-group" role="group" aria-labelledby={heading} key={label}>
                        <p className="sidebar-caption" id={heading}>{label}</p>
                        {entries.map(({entry,Icon})=>{
                            const link = <a key={entry.path} href={entry.path} aria-current={entry.title===page.title?'page':undefined}>
                                <Icon size={17} aria-hidden="true"/>
                                <span>{navigationLabels[entry.title]??entry.title}</span>
                                {entry.title===page.title&&<span className="nav-current-dot"/>}
                            </a>;
                            if(entry.title==='Cards'&&can('templates.view'))return null;
                            if(entry.title!=='Templates'||!can('cards.view'))return link;
                            return <details className="studio-template-links" key={entry.path} open={['Templates','Cards'].includes(page.title)||undefined}>
                                <summary><Layers size={17} aria-hidden="true"/>Templates</summary>
                                {link}
                                <a href={adminPath('/cards')} aria-current={page.title==='Cards'?'page':undefined}>Invitation cards</a>
                            </details>;
                        })}
                    </div>;
                })}
            </nav>
            <a href="/" target="_blank" rel="noopener noreferrer" className="studio-public-link"><Globe size={16}/> View public website <ExternalLink size={13}/></a>
            <div className="operator">
                {access && <div className="operator-identity"><span className="operator-avatar">{access.operator.name.trim().slice(0,1)}</span><div><strong>{access.operator.name}</strong><small>Studio administrator</small></div></div>}
                <button type="button" className="secondary" onClick={signOut} disabled={busy}><LogOut size={14}/> Sign out</button>
            </div>
        </aside>

        <main className="workspace">
            <div className="workspace-topbar"><button className="admin-menu" aria-label="Toggle studio navigation" aria-controls="studio-sidebar" aria-expanded={mobileNav} onClick={()=>setMobileNav(!mobileNav)}>{mobileNav?<X size={20}/>:<Menu size={20}/>}</button><span>STUDIO <span>/</span> {page.title}</span><div><span className="studio-status"><span/> Studio workspace</span><span className="topbar-avatar">{access?.operator.name.trim().slice(0,1)||'S'}</span></div></div>
            <header className="page-header"><div><p className="admin-eyebrow">{page.title==='Dashboard'?'A LITTLE ORGANISATION. A LOT OF POSSIBILITY.':'YOUR INVITATION STUDIO'}</p><h1 tabIndex={-1}>{page.title==='Dashboard'?`Welcome back${access?', '+access.operator.name.split(' ')[0]:''}.`:pageLabel}</h1><p>{page.description}</p></div>{page.title==='Dashboard'&&can('invitations.create')&&<a className="primary admin-create" href={adminPath('/invitations')}><Plus size={16}/> Create an invitation</a>}</header>
            {error && <p className="message error" role="alert">{error}</p>}
            {notice && <p className="message success" role="status">{notice}</p>}

            {!access&&!error&&<p role="status">Loading workspace permissions…</p>}
            {access&&!can(pagePermissions[page.title])&&<p role="alert">Your role cannot access this page.</p>}
            {access&&can(pagePermissions[page.title])&&<>
            {page.title === 'Dashboard' && <section className="metrics" aria-label="Wedding invitation metrics">
                {metrics.filter(([,module])=>can(module==='Template management'?'templates.view':module==='Lead management'?'leads.view':'invitations.view')).map(([label, module]) => {
                    const leadMetric = module === 'Lead management';
                    const templateMetric = module === 'Template management';
                    const count = templateMetric ? templateCount
                        : leadMetric ? (label === 'New leads' ? leadCounts?.new : leadCounts?.total)
                        : label === 'Active invitations' ? invitationCounts?.active : invitationCounts?.total;
                    const failed = templateMetric ? templateCountFailed : leadMetric ? countsFailed : invitationCountsFailed;
                    return <article className="panel metric" key={label}>
                        <span className="metric-icon">{templateMetric?<Layers size={19}/>:leadMetric?<MessageSquare size={19}/>:<Mail size={19}/>}</span>
                        <h2>{label}</h2>
                        <strong>{count?.toLocaleString() ?? '—'}</strong>
                        {count === undefined && <p>{failed ? 'Count unavailable' : 'Loading count…'}</p>}
                    </article>;
                })}
            </section>}

            {page.title==='Dashboard'&&can('analytics.view')&&<div className="dashboard-privacy"><Suspense fallback={null}><PrivacyAdmin compact/></Suspense></div>}
            {page.title==='Dashboard'&&can('invitations.create')&&<div className="dashboard-lower"><section className="studio-welcome-card"><span className="admin-eyebrow">FROM A FIRST HELLO TO THE BIG DAY</span><h2>A beautiful celebration<br/>starts in your studio.</h2><p>Bring a couple’s story to life. Choose a design, add the details and prepare an invitation worth opening.</p><a href={adminPath('/invitations')}>Start a new invitation <ArrowUpRight size={17}/></a><Flower2 className="dashboard-flower"/></section><section className="panel studio-shortcuts"><div className="section-header"><h2>Your next step</h2><span className="muted">QUICK LINKS</span></div>{[[adminPath('/leads'),'Follow up on inquiries','Turn a first conversation into a beautiful beginning.'],[adminPath('/templates'),'Curate your collection','Designs, categories, prices and published versions.'],[adminPath('/settings/business'),'Keep your studio connected','Update the WhatsApp number customers use to order.']].map(([href,title,copy])=><a key={href} href={href}><div><strong>{title}</strong><p>{copy}</p></div><ArrowUpRight size={17}/></a>)}</section><section className="panel studio-overview"><div><CheckCircle2 size={22}/><div><h2>One studio. Every detail.</h2><p>Content, media, RSVP responses and publishing — all in one workspace.</p></div></div><a href={adminPath('/media')}>Open media library <ArrowUpRight size={16}/></a></section></div>}

            {page.title === 'Categories' && <Suspense fallback={<p>Loading categories…</p>}><Categories manage={can('categories.manage')}/></Suspense>}
            {page.title === 'Testimonials' && <Suspense fallback={<p>Loading testimonials…</p>}><Testimonials key={pathname.split('?')[0]} pathname={pathname} manage={can('testimonials.manage')}/></Suspense>}
            {page.title==='Analytics'&&<Suspense fallback={<p>Loading analytics…</p>}><Analytics canExport={can('analytics.export')}/></Suspense>}
            {page.title==='SEO'&&<Suspense fallback={<p>Loading SEO…</p>}><SeoConfiguration manage={can('seo.manage')}/></Suspense>}
            {page.title==='Audit'&&<Suspense fallback={<p>Loading activity…</p>}><Audit/></Suspense>}
            {(page.title==='Website'||configurationPages.includes(page.title))&&page.title!=='Configuration'&&
                <nav className="settings-tabs" aria-label="Website and studio settings">
                    {settingsLinks.map(entry=><a key={entry.path} href={entry.path} aria-current={page.title===entry.title?'page':undefined}>{entry.title==='Configuration'?'All settings':navigationLabels[entry.title]??entry.title}</a>)}
                </nav>}
            {page.title==='Configuration'&&<div className="configuration-grid">{settingsLinks.filter(p=>p.title!=='Configuration').map(p=><a className="panel" key={p.path} href={p.path}><Globe size={24}/><h2>{navigationLabels[p.title]??p.title}</h2><p>{p.description}</p><span>Open settings →</span></a>)}</div>}
            {['Business','Privacy','Maintenance'].includes(page.title)&&<Suspense fallback={<p>Loading settings…</p>}><Configuration key={page.title} section={page.title.toLowerCase() as 'business'|'privacy'|'maintenance'} manage={can(page.title.toLowerCase()+'.manage')}/></Suspense>}
            {page.title === 'Website' && <Suspense fallback={<p>Loading settings…</p>}><WebsiteSettings /></Suspense>}
            {page.title === 'Leads' && <Suspense fallback={<p role="status">Loading leads…</p>}><Leads can={can} key={pathname}/></Suspense>}
            {page.title === 'Cards' && <Suspense fallback={<p role="status">Loading card studio…</p>}><CardStudio can={can}/></Suspense>}
            {page.title === 'Templates' && <Suspense fallback={<p role="status">Loading templates…</p>}><Templates key={pathname.split('?')[0]} pathname={pathname} can={can}/></Suspense>}
            {page.title === 'Invitations' && <Suspense fallback={<p role="status">Loading invitations…</p>}><Invitations can={can} key={pathname} /></Suspense>}
            {page.title === 'Features' && <section className="panel">
                <Suspense fallback={<p role="status">Loading feature settings…</p>}><FeatureSettings scope="global" /></Suspense>
            </section>}
            {page.title === 'Media' && <Suspense fallback={<p role="status">Loading media…</p>}><MediaLibrary /></Suspense>}
            {!access && !error && ['Users', 'Roles', 'Permissions'].includes(page.title) && <p role="status">Loading access settings…</p>}
            {page.title === 'Users' && access && <section className="panel form-panel">
                <h2>Operator account</h2>
                {!access.can_manage_access && <p>Only the studio owner can change access settings.</p>}
                <form noValidate onSubmit={event => save(event, '/operator', 'PUT', form => ({
                    name: form.get('name'), email: form.get('email'),
                    role_ids: form.getAll('selection').map(Number),
                }))}>
                    <fieldset key={access.operator.name + access.operator.email + access.operator.role_ids.join(',')} disabled={busy||!access?.can_manage_access}>
                        <label>Name<input name="name" defaultValue={access.operator.name} maxLength={255} data-required="true" /></label>
                        <label>Email address<input name="email" type="email" defaultValue={access.operator.email} maxLength={254} data-required="true" /></label>
                        <Selection label="Roles" items={access.roles} selected={access.operator.role_ids} protectedKey="operator" />
                        {passwordInput}
                        <button type="submit" className="primary">Save account</button>
                    </fieldset>
                </form>
            </section>}

            {items&&<p className="muted">The owner role is protected. Built-in permission keys are enforced by the API. Custom keys require a developer to bind them to a new action. Role presets can be edited; customer accounts are not enabled. Access management can grant privileges, so reserve it for trusted administrators.</p>}
            {items && access && <section className="panel list-panel">
                <div className="section-header"><h2>{page.title}</h2>
                    <button type="button" className="primary" disabled={busy||!access?.can_manage_access} onClick={() => { setEditor('new'); setDeletion(null); }}>Add {noun}</button>
                </div>
                <div className="table-scroll">
                    <table><thead><tr><th scope="col">Name</th><th scope="col">Key</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
                        <tbody>{items.map(item => <tr key={item.id}>
                            <th scope="row">{item.name}</th>
                            <td><code>{item.key}</code></td>
                            <td className="actions">{(rolePage ? item.key === 'operator' : access.system_permissions.includes(item.key))
                                ? <span className="muted">Built in</span>
                                : <>
                                    <button type="button" className="link-button" disabled={busy||!access?.can_manage_access} onClick={() => { setEditor(item); setDeletion(null); }}>Edit<span className="sr-only"> {item.name}</span></button>
                                    <button type="button" className="link-button danger" disabled={busy||!access?.can_manage_access} onClick={() => { setDeletion(item); setEditor(null); }}>Delete<span className="sr-only"> {item.name}</span></button>
                                </>}
                            </td>
                        </tr>)}</tbody>
                    </table>
                </div>
            </section>}

            {access && access?.can_manage_access && editor !== null && <section className="panel form-panel" aria-label={`${editing ? 'Edit' : 'Add'} ${noun}`}>
                <h2>{editing ? `Edit ${editing.name}` : `Add ${noun}`}</h2>
                <form noValidate key={editing?.id ?? 'new'} onSubmit={event => save(
                    event, `/${resource}${editing ? `/${editing.id}` : ''}`, editing ? 'PUT' : 'POST',
                    form => ({
                        name: form.get('name'),
                        ...(editing ? {} : { key: form.get('key') }),
                        ...(rolePage ? { permission_ids: form.getAll('selection').map(Number) } : {}),
                    }),
                )}>
                    <fieldset disabled={busy}>
                        <label>Name<input name="name" defaultValue={editing?.name} maxLength={255} data-required="true" /></label>
                        {!editing && <label>Key<input name="key" pattern="[a-z][a-z0-9._\-]*" maxLength={100} data-required="true" /></label>}
                        {rolePage && <Selection label="Permissions" items={access.permissions} selected={selectedPermissions} />}
                        {passwordInput}
                        <div className="form-actions"><button className="primary" type="submit">Save {noun}</button>
                            <button className="secondary" type="button" onClick={() => setEditor(null)}>Cancel</button></div>
                    </fieldset>
                </form>
            </section>}

            {deletion && access?.can_manage_access && <section className="panel form-panel">
                <h2>Delete {deletion.name}?</h2>
                <form noValidate key={deletion.id} onSubmit={event => save(event, `/${resource}/${deletion.id}`, 'DELETE', () => ({}))}>
                    <fieldset disabled={busy}>
                        {passwordInput}
                        <div className="form-actions"><button className="primary destructive" type="submit">Delete {noun}</button>
                            <button className="secondary" type="button" onClick={() => setDeletion(null)}>Cancel</button></div>
                    </fieldset>
                </form>
            </section>}
            </>}
        </main>
    </div>;
}

