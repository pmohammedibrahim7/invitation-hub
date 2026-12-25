import type {InvitationRenderData} from './renderer';
import Palace from './palace-shared-v2/Palace';
import './courtyard-study.css';

export default function Courtyard(data:InvitationRenderData) {
    return <div className="courtyard-study">
        <Palace data={data} faith="muslim" entryLabel="Palace doors"
            sceneImage="/images/templates/nikah-storybook-v1/palace-lake.webp"
            entryScene={(opening, open, skip) => <div className={'court-entry' + (opening ? ' doors-open' : '')}>
                <div className="court-sky" aria-hidden="true"><i/><i/></div>
                <div className="court-garland" aria-hidden="true">{[0,1,2,3,4].map(i=><i key={i}/>)}</div>
                <header><span>A wedding invitation</span><h2 id="pl-entry-title" tabIndex={-1}>{data.groom} &amp; {data.bride}</h2></header>
                <button className="court-doors" onClick={open} disabled={opening} aria-label="Open the palace doors">
                    {['left','right'].map(side=><span key={side} className={'court-leaf court-'+side}><i/><b/><i/></span>)}
                </button>
                <p role="status">{opening ? 'Welcome to the celebration' : 'Touch the doors to enter'}</p>
                <button className="court-skip" onClick={skip}>Skip intro</button>
            </div>}
        />
    </div>;
}
