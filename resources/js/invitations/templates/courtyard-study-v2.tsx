import type {InvitationRenderData} from './renderer';
import Palace from './palace-shared-v2/Palace';
import './courtyard-study-v2.css';

const artwork = '/images/templates/courtyard-study-v2/';

function Entrance({opening, open, skip, names}: {opening:boolean; open:()=>void; skip:()=>void; names:string}) {
    return <div className={'mughal-entry' + (opening ? ' is-opening' : '')}>
        <div className="mughal-scene" aria-hidden="true">
            <img className="mughal-backdrop" src={artwork+'palace_entrance_open.webp'} alt=""/>
            <img className="mughal-leaf left" src={artwork+'palace_door_left.webp'} alt=""/>
            <img className="mughal-leaf right" src={artwork+'palace_door_right.webp'} alt=""/>
            <img className="mughal-closed" src={artwork+'palace_entrance_closed.webp'} alt=""/>
        </div>
        <button className="mughal-enter" onClick={open} disabled={opening} aria-label="Open the palace doors">
            <span>{opening ? 'Welcome inside' : 'Open the palace doors'}</span>
        </button>
        <header><h2 id="pl-entry-title" tabIndex={-1}>{names}</h2></header>
        <button className="mughal-skip" onClick={skip}>Skip intro</button>
    </div>;
}

export default function Courtyard(data:InvitationRenderData) {
    return <div className="mughal-courtyard"><Palace data={data} faith="muslim" entryLabel="Palace doors"
        sceneImage={artwork+'palace_entrance_open.webp'}
        entryScene={(opening,open,skip)=><Entrance opening={opening} open={open} skip={skip} names={data.groom+' & '+data.bride}/>}/>
    </div>;
}
