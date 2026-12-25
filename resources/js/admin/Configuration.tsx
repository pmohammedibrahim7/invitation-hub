import {useEffect,useState,type FormEvent} from 'react';
import {read,write,upload,errorMessage} from './api';
import PrivacyAdmin from './PrivacyAdmin';
import {notifyPrivacyChanged} from '../privacy/preferences';

const sections={business:{title:'Business & contact',copy:'Public business identity and contact details.',fields:{business_name:'Business / website name',business_place:'Business place / address',business_phone:'Contact number',business_email:'Contact email',whatsapp:'WhatsApp number',whatsapp_message:'General WhatsApp message',whatsapp_template_message:'Template WhatsApp message',instagram_dm_url:'Instagram link',meta_pixel_id:'Meta Pixel ID or code (optional)'}},privacy:{title:'Privacy & policies',copy:'Recommended policy text stays published. Add your business clauses and grievance contact here.',fields:{privacy_email:'Privacy / grievance email',privacy_policy:'Additional privacy policy clauses',terms_policy:'Additional terms and conditions'}},maintenance:{title:'Retention & maintenance',copy:'Keep expiry and legal holds aligned with your business obligations.',fields:{wedding_cleanup_enabled:'Automatically clean expired websites (three months) and card / inquiry data (seven days)'}}};
export type ConfigSection=keyof typeof sections;
const logoVariants = [
    {kind: 'logo', key: 'logo_url', title: 'Dark logo', use: 'Used on the light public navbar and in the admin panel.'},
    {kind: 'light logo', key: 'light_logo_url', title: 'Light logo', use: 'Used on the burgundy homepage navbar before scrolling and in the dark public footer.'},
] as const;
const brandingKeys = {logo: 'logo_url', 'light logo': 'light_logo_url', favicon: 'favicon_url'} as const;

export default function Configuration({section,manage}:{section:ConfigSection;manage:boolean}){
 const [data,setData]=useState<Record<string,string|boolean>>(),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const definition=sections[section];
 useEffect(()=>{setData(undefined);setError('');setNotice('');void read<{data:Record<string,string|boolean>}>('/api/v1/admin/settings/'+section).then(r=>setData(r.data)).catch(e=>setError(errorMessage(e)))},[section]);
 async function updateBranding(kind: keyof typeof brandingKeys, file?: File){
    const isFavicon = kind === 'favicon';
    const maxMegabytes = isFavicon ? 1 : 2;
    const key = brandingKeys[kind];
    const endpoint = '/api/v1/admin/settings/business/'+(kind === 'light logo' ? 'logo/light' : kind);
    setBusy(true);
    setError('');
    setNotice('');
    try {
        if (file && (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > maxMegabytes*1024*1024)) {
            throw new Error('Choose a PNG, JPG or WebP up to '+maxMegabytes+' MB.');
        }
        const form = new FormData();
        if (file) form.append(isFavicon ? 'favicon' : 'logo', file);
        const result = file
            ? await upload<{data:Record<typeof key,string>}>(endpoint, form)
            : await write<{data:Record<typeof key,string>}>(endpoint, 'DELETE');
        const url = result.data[key];
        setData(current=>({...current,[key]:url}));
        if (isFavicon) {
            const link = document.querySelector<HTMLLinkElement>('#site-favicon');
            if (!url) {
                link?.remove();
            } else if (link) {
                link.href = url;
            } else {
                const icon = document.createElement('link');
                icon.id = 'site-favicon';
                icon.rel = 'icon';
                icon.type = 'image/png';
                icon.sizes.add('64x64');
                icon.href = url;
                document.head.append(icon);
            }
        } else if (kind === 'logo') {
            window.dispatchEvent(new Event('studio-branding-changed'));
        }
        const name = isFavicon ? 'Favicon' : kind === 'logo' ? 'Dark logo' : 'Light logo';
        setNotice(name+(file ? ' updated.' : ' removed.'));
    } catch(e) {
        setError(errorMessage(e));
    } finally {
        setBusy(false);
    }
 }
 async function save(e:FormEvent){e.preventDefault();setBusy(true);setError('');setNotice('');try{setData((await write<{data:Record<string,string|boolean>}>('/api/v1/admin/settings/'+section,'PUT',Object.fromEntries(Object.entries(data??{}).filter(([key])=>!Object.values(brandingKeys).some(brandingKey=>brandingKey===key))))).data);notifyPrivacyChanged();window.dispatchEvent(new Event('studio-branding-changed'));setNotice('Settings saved.')}catch(e){setError(errorMessage(e))}finally{setBusy(false)}}
 return <><section className="panel form-panel"><h2>{definition.title}</h2><p>{definition.copy}</p>{!manage&&<p className="muted">Your role has read-only access.</p>}{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}{data?<form noValidate onSubmit={save}><fieldset disabled={busy||!manage}>{section==='business'&&logoVariants.map(({kind,key,title,use})=><section key={kind} className="business-logo-settings" data-light-logo={kind==='light logo'}>
    <h3>{title}</h3>
    <p>{use}</p>
    {data[key]&&<img src={String(data[key])} alt={'Current '+title.toLowerCase()}/>}
    <label>Upload {title.toLowerCase()}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];if(file)void updateBranding(kind,file);e.target.value=''}}/></label>
    <small>PNG, JPG or WebP · up to 2 MB. Transparent PNG recommended.</small>
    {data[key]&&<button type="button" className="secondary" onClick={()=>void updateBranding(kind)}>Remove {title.toLowerCase()}</button>}
 </section>)}
 {section==='business'&&<section className="business-logo-settings">
    <h3>Site favicon</h3>
    {data.favicon_url&&<img src={String(data.favicon_url)} alt="Current site favicon"/>}
    <label>Upload favicon<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];if(file)void updateBranding('favicon',file);e.target.value=''}}/></label>
    <small>PNG, JPG or WebP · up to 1 MB. Use a square image for the browser tab icon.</small>
    {data.favicon_url&&<button type="button" className="secondary" onClick={()=>void updateBranding('favicon')}>Remove favicon</button>}
 </section>}{Object.entries(definition.fields).map(([key,label])=><label key={key}>{key==='wedding_cleanup_enabled'?<><input name="wedding_cleanup_enabled" type="checkbox" checked={Boolean(data[key])} onChange={e=>setData({...data,[key]:e.target.checked})}/> {label}</>:<>{label}{key.includes('policy')||key==='business_place'||key.includes('message')||key==='meta_pixel_id'?<><textarea name={key} className={key==='meta_pixel_id'?'meta-pixel-id-input':undefined} rows={key==='meta_pixel_id'?5:key.includes('policy')?10:3} value={String(data[key]??'')} data-required={key.includes('message')} data-rule={key==='meta_pixel_id'?'meta-pixel-id':undefined} maxLength={key==='meta_pixel_id'?3000:key.includes('policy')?15000:key.includes('message')?1000:500} onChange={e=>setData({...data,[key]:e.target.value})}/>{key==='meta_pixel_id'&&<small>Paste either the numeric ID or Meta's standard Pixel code. Only the ID is saved; pasted JavaScript is never executed.</small>}</>:<><input name={key} data-rule={key==='instagram_dm_url'?'instagram-dm':undefined} type={key==='instagram_dm_url'?'url':key.includes('email')?'email':key.includes('phone')||key==='whatsapp'?'tel':'text'} value={String(data[key]??'')} data-required={key==='business_name'} maxLength={key==='instagram_dm_url'?100:key.includes('email')?254:key==='business_name'?160:30} onChange={e=>setData({...data,[key]:e.target.value})}/></>}</>}</label>)}{section==='business'&&<p>WhatsApp number must include the country code. Template messages support {'{template_name}'}, {'{template_slug}'}, {'{price}'} and {'{preview_url}'}. Design name, reference and preview link are always included. Use your profile link https://www.instagram.com/yourusername/ as a fallback, or https://ig.me/m/yourusername for direct messages. Visitors can open your profile and choose Message. Leave blank to hide Instagram buttons. Visitors must send the message themselves.</p>}{section==='privacy'&&<p><a href="/privacy-policy" target="_blank" rel="noopener noreferrer">Read privacy notice</a> · <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">Read terms</a>. Plain text only; changes renew optional-cookie choices.</p>}{section==='maintenance'&&<><p>Erasure is irreversible. Per-invitation legal holds preserve necessary records privately. Backups and third-party copies require separate handling.</p><p>Schedule <code>POST /api/v1/cron/privacy-cleanup</code> hourly with a dedicated bearer token and JSON <code>{'{"dry_run":false}'}</code>. Generate your server credentials with <code>php artisan privacy:cron-token</code>; keep the hash in the private server environment. Start with <code>{'{"dry_run":true}'}</code>.</p></>}{manage&&<button type="submit" className="primary">{busy?'Saving…':'Save settings'}</button>}</fieldset></form>:!error&&<p>Loading settings…</p>}</section>{section==='privacy'&&<PrivacyAdmin readOnly={!manage}/>}</>;
}
