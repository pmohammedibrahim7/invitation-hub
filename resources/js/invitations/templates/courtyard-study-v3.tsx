import type {InvitationRenderData} from './renderer';
import Palace from './palace-shared-v2/Palace';
import './courtyard-study-v3.css';

const artwork = '/images/templates/courtyard-study-v2/';

const finishes = {
    marigold: {primary:'#56321e',gold:'#d4a65d',paper:'#fcf1dd'},
    wine: {primary:'#542427',gold:'#d9ad72',paper:'#fff1e3'},
    ivory: {primary:'#715039',gold:'#c79453',paper:'#fff8eb'},
    rose: {primary:'#79473b',gold:'#e2b482',paper:'#fbeee6'},
    indigo: {primary:'#353038',gold:'#d5ab71',paper:'#f9eee0'},
    emerald: {primary:'#41291f',gold:'#deb779',paper:'#faf0de'},
};

function Entrance({opening, open, skip, names, action, hint, skipLabel}: {opening:boolean; open:()=>void; skip:()=>void; names:string; action:string; hint:string; skipLabel:string}) {
    return <div className={'mughal-entry' + (opening ? ' is-opening' : '')}>
        <div className="mughal-scene" aria-hidden="true">
            <img className="mughal-backdrop" src={artwork+'palace_entrance_open.webp'} alt=""/>
            <div className="courtyard-dawn"><i/></div>
            <img className="mughal-leaf left" src={artwork+'palace_door_left.webp'} alt=""/>
            <img className="mughal-leaf right" src={artwork+'palace_door_right.webp'} alt=""/>
            <img className="mughal-closed" src={artwork+'palace_entrance_closed.webp'} alt=""/>
        </div>
        <button className="mughal-enter" onClick={open} disabled={opening} aria-label={action}>
            <span>{action}</span>
        </button>
        <p style={{position:'absolute',zIndex:1,bottom:'13%',left:'5%',width:'90%',margin:0,textAlign:'center',fontSize:'clamp(13px,1.5vw,18px)',textShadow:'0 2px 12px #201108'}}>{hint}</p>
        <header><h2 id="pl-entry-title" tabIndex={-1}>{names}</h2></header>
        <button className="mughal-skip" onClick={skip}>{skipLabel}</button>
    </div>;
}

export default function Courtyard(data:InvitationRenderData) {
    return <CourtyardScene data={data} faith="muslim"/>;
}

export function CourtyardScene({data, faith, revealNames=false}: {revealNames?:boolean; data:InvitationRenderData; faith:'muslim'|'hindu'}) {
    return <div className="courtyard-dawn-theme"><Palace data={data} faith={faith} entryLabel="Palace doors"
        entryDuration={revealNames ? 6800 : 4300} themeOptions={finishes} sceneImage={artwork+'palace_entrance_open.webp'}
        entryScene={(opening,open,skip)=><><Entrance opening={opening} open={open} skip={skip} names={data.groom+' & '+data.bride} action={data.templateCopy?.entry_action||'Open the palace doors'} hint={data.templateCopy?.entry_hint||'A new chapter begins beyond these doors'} skipLabel={data.templateCopy?.skip_label||'Skip intro'}/>
            {opening && revealNames && <div className="courtyard-names" aria-hidden="true">
                <span>{data.groom}</span>
                <i>&amp;</i>
                <span>{data.bride}</span>
            </div>}
        </>}/>
    </div>;
}
