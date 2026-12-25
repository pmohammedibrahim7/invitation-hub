import {useSyncExternalStore,type ComponentProps} from 'react';
import {subscribe,getPreferences,openPreferences} from './preferences';
import './privacy.css';

export default function ExternalFrame(props:ComponentProps<'iframe'>){
 const preferences=useSyncExternalStore(subscribe,getPreferences,getPreferences);
 const venueMap=props.src?.match(/^https:\/\/(?:maps\.google\.com|www\.google\.com)\/maps(?:\/|\?|$)/);
 if(venueMap||preferences.external_content)return <iframe {...props}/>;
 return <div className={`${props.className??''} privacy-frame`} style={props.style} role="group" aria-label={props.title||'External content'}><p>{props.title||'Map or external media'}</p><p>This embed connects to an external provider.</p><button type="button" onClick={openPreferences}>Choose external content settings</button><a href="/privacy-policy">Privacy notice</a></div>;
}
