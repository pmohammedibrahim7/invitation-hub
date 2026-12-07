import {useState,useSyncExternalStore,useEffect} from 'react';
import {getPreferences,subscribe} from '../../../privacy/preferences';
import {mapEmbed} from '../eventData';

export default function VenueMap({payload,place,title}:{payload:Record<string,unknown>;place:string;title:string}){
    const preferences=useSyncExternalStore(subscribe,getPreferences,getPreferences);
    const [requested,setRequested]=useState(false);
    useEffect(()=>setRequested(false),[preferences,place,payload.map_url]);
    const src=mapEmbed(payload,place);
    if(!new URL(src).searchParams.get('q'))return null;
    return <div className="pi-map">{preferences.external_content||requested
        ?<iframe title={title} src={src} loading="lazy" referrerPolicy="no-referrer" allowFullScreen/>
        :<button type="button" aria-label={'View Google map for '+title} onClick={()=>setRequested(true)}>View Google map</button>}
    </div>;
}
