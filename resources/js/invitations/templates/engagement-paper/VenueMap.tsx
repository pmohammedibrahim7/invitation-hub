import {mapEmbed} from '../eventData';

export default function VenueMap({payload,place,title}:{payload:Record<string,unknown>;place:string;title:string}){
    const src=mapEmbed(payload,place);
    if(!new URL(src).searchParams.get('q'))return null;
    return <div className="pi-map"><iframe title={title} src={src} loading="lazy" referrerPolicy="no-referrer" allowFullScreen/></div>;
}
