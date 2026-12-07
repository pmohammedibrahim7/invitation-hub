import {useEffect,useRef,useState} from 'react';

export default function FormatToggle({enabled=true,disabled=false,label='Active'}:{enabled?:boolean;disabled?:boolean;label?:string}){
 const [on,setOn]=useState(enabled);const root=useRef<HTMLDivElement>(null);
 useEffect(()=>{setOn(enabled)},[enabled]);
 useEffect(()=>{const form=root.current?.closest('form');const reset=()=>setOn(enabled);form?.addEventListener('reset',reset);return()=>form?.removeEventListener('reset',reset)},[enabled]);
 return <div className="format-toggle-field" ref={root}><button type="button" className="format-toggle" role="switch" aria-label={label} aria-checked={on} disabled={disabled} onClick={()=>setOn(value=>!value)}><span className="format-toggle-track" aria-hidden="true"><span/></span><span>{label}: {on?'On':'Off'}</span></button><input type="hidden" name="active" value="1" disabled={!on||disabled}/></div>;
}
