import {useRef} from 'react';
import defaults from '../public/site-design.json';

type Links=typeof defaults.navigation_links;
export default function DesignLinksEditor({links,onChange}:{links:Links;onChange:(links:Links)=>void}){
    const next=useRef(0);
    const ids=useRef<number[]>([]);
    while(ids.current.length<links.length)ids.current.push(next.current++);
    function move(i:number,by:number){
        const copy=[...links],dest=i+by;
        [copy[i],copy[dest]]=[copy[dest],copy[i]];
        [ids.current[i],ids.current[dest]]=[ids.current[dest],ids.current[i]];
        onChange(copy);
    }
    return <section className="design-links-editor" aria-labelledby="design-links-title">
        <h3 id="design-links-title">Designs dropdown links</h3>
        <p className="muted">Add links, change their order, or remove every link to hide the dropdown.</p>
        <datalist id="design-menu-destinations">{defaults.navigation_links.map(link=><option key={link.href} value={link.href}>{link.label}</option>)}</datalist>
        <div className="design-links-list">
            {links.map((link,i)=><fieldset key={ids.current[i]} className="design-link-row">
                <legend className="sr-only">{link.label||'New menu link'}</legend>
                <div className="design-link-fields">
                    <label>Link label<input name={'menu_label_'+i} data-required="true" maxLength={80} value={link.label} onChange={e=>onChange(links.map((item,n)=>n===i?{...item,label:e.target.value}:item))}/></label>
                    <label>Destination<input name={'menu_path_'+i} data-required="true" maxLength={500} pattern={String.raw`/(?!/)[^\s\\]*`} title="Use a local path beginning with a single slash, such as /templates." placeholder="/templates" list="design-menu-destinations" value={link.href} onChange={e=>onChange(links.map((item,n)=>n===i?{...item,href:e.target.value}:item))}/></label>
                </div>
                <div className="form-actions design-link-actions">
                    <button type="button" className="secondary" disabled={!i} onClick={()=>move(i,-1)}>Move up</button>
                    <button type="button" className="secondary" disabled={i===links.length-1} onClick={()=>move(i,1)}>Move down</button>
                    <button type="button" className="secondary danger" onClick={()=>{ids.current.splice(i,1);onChange(links.filter((_,n)=>n!==i))}}>Remove link</button>
                </div>
            </fieldset>)}
        </div>
        <div className="form-actions design-link-actions"><button type="button" className="secondary" disabled={links.length>=30} onClick={()=>onChange([...links,{label:'',href:''}])}>Add link</button>
        <button type="submit" className="primary">Save public website</button></div>
    </section>;
}
