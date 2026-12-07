import {useEffect,useState,type FormEvent} from 'react';
import {errorMessage,read,write} from './api';
import DesignLinksEditor from './DesignLinksEditor';
import defaults from '../public/site-design.json';
import './website-settings.css';

type Design = typeof defaults;
type Field = keyof Design;
const groups = {
    hero:'Homepage hero', theme:'Colors and motion', navigation:'Navigation',
    collection:'Design collection', occasions:'Occasions', features:'Features', process:'How it works',
    faq:'Frequently asked questions', reviews:'Testimonials', products:'Website and card links',
    cta:'Closing call to action', footer:'Footer', contact:'Contact page', about:'About page',
    detail:'Template detail page', sitemap:'Sitemap',
};

function label(key:Field) {
    const name=key.slice(key.indexOf('_')+1).replaceAll('_',' ').replace(/(\D)(\d+)$/,'$1 $2');
    return name[0].toUpperCase()+name.slice(1);
}

export default function WebsiteSettings() {
    const endpoint='/api/v1/admin/website';
    const [design,setDesign]=useState<Design>();
    const [busy,setBusy]=useState(false);
    const [error,setError]=useState('');
    const [notice,setNotice]=useState('');
    useEffect(()=>{
        let mounted=true;
        void read<{data:{site_design:Design}}>(endpoint).then(({data})=>{
            if(mounted)setDesign(data.site_design);window.dispatchEvent(new Event('studio-branding-changed'));
        }).catch(failure=>{if(mounted)setError(errorMessage(failure))});
        return()=>{mounted=false};
    },[]);

    function change(key:Field,value:string|boolean) {
        setDesign(current=>current?{...current,[key]:value}:current);
    }

    async function save(event:FormEvent) {
        event.preventDefault();
        if(!design)return;
        setBusy(true);setError('');setNotice('');
        try {
            const { navigation_logo, ...websiteDesign } = design;
            const {data}=await write<{data:{site_design:Design}}>(endpoint,'PUT',{site_design:websiteDesign});
            setDesign(data.site_design);window.dispatchEvent(new Event('studio-branding-changed'));
            setNotice('Public website settings saved.');
        } catch(failure) {setError(errorMessage(failure))}
        finally {setBusy(false)}
    }

    return <section className="panel form-panel website-settings">
        <header className="section-header website-settings-header">
            <div>
                <h2>Public website design</h2>
                <p className="muted">Manage navigation, page content, and appearance.</p>
            </div>
            <a className="secondary" href="/" target="_blank" rel="noreferrer">Open public website</a>
        </header>
        {error&&<p className="message error" role="alert">{error}</p>}
        {notice&&<p className="message success" role="status">{notice}</p>}
        {!design&&!error&&<p role="status">Loading website settings…</p>}
        {design&&<form noValidate onSubmit={save}>
            <fieldset className="website-settings-form" disabled={busy}>
                <DesignLinksEditor links={design.navigation_links??defaults.navigation_links} onChange={links=>setDesign({...design,navigation_links:links})}/>
                <div className="website-settings-sections">
                    {Object.entries(groups).map(([group,heading])=><details key={group} className="website-settings-group">
                        <summary>{heading}</summary>
                        <div className="website-settings-fields">
                        {group==='hero'&&<p>The palace image appears in the hero and phone. Main, second, and third supply fallback artwork for occasion tiles. Use a public HTTPS image address or a local image path such as /images/templates/moonlit-pavilion-v1.jpg. Leave an image field blank to hide it.</p>}
                        {group==='reviews'&&<p>Edit individual customer quotes in Testimonials.</p>}
                        {(Object.keys(defaults) as Field[]).filter(key=>key!=='navigation_logo'&&key.startsWith(group+'_')).map(key=>{
                            const value=design[key];
                            if(Array.isArray(value))return null;
                            if(typeof value==='boolean')return <label className="check" key={key}>
                                <input name={key} type="checkbox" role="switch" checked={value} onChange={e=>change(key,e.target.checked)}/>
                                {key.endsWith('_show')?'Show section':label(key)}
                            </label>;
                            const multiline=/description|answer|copy/.test(key);
                            return <label key={key}>{label(key)}
                                {multiline?<textarea name={key} maxLength={1000} rows={3} value={value} onChange={e=>change(key,e.target.value)}/>:
                                    <input name={key} maxLength={1000} type={group==='theme'?'color':'text'} value={value} onChange={e=>change(key,e.target.value)}/>}
                            </label>;
                        })}
                        </div>
                    </details>)}
                </div>
                <div className="form-actions website-settings-save"><button className="primary" type="submit">{busy?'Saving…':'Save public website'}</button></div>
            </fieldset>
        </form>}
    </section>;
}
