import {Flower2, Lamp} from 'lucide-react';
import PaperInvitation from './PaperInvitation';
import {ScratchCountdown} from '../moonlit-pavilion-v1/ScratchCountdown';
import {sectionTitle} from '../../SectionHeading';
import type {InvitationRenderData} from '../renderer';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource/amiri/arabic-400.css';
import './pavilions.css';

const editions = {
    lantern: {seal:Lamp, action:'Open the lantern gates', foil:'#b89354'},
    conservatory: {seal:Flower2, action:'Lift the magnolia seal', foil:'#baa97b'},
};

export default function PavilionInvitation({design,data}:{design:keyof typeof editions;data:InvitationRenderData}){
    const {seal:Seal,action,foil}=editions[design];
    const envelope=<span className="pv-stage" aria-hidden="true"><span className="pv-object">
        <span className="pv-letter"><Seal/>{data.bride.trim()[0]} · {data.groom.trim()[0]}</span>
        {design==='lantern' ? <><span className="pv-door"/><span className="pv-door pv-door-right"/></>
        : <><span className="pv-pocket"/><span className="pv-flap"/></>}
        <span className="pv-seal"><Seal/></span>
    </span></span>;

    const lightScene=<span className="pv-light-scene" aria-hidden="true">
        <span className="pv-light-wash"/>
        <span className="pv-orb"/>
    </span>;

    return <PaperInvitation wedding palette={design} data={data} artwork={'/images/pavilion-editions/'+design+'.webp'}
        cover={{envelope,scene:lightScene,seal:Seal,action,duration:2480}}
        renderCountdown={section=>data.countdownAt && <div className="pv-countdown">
            {sectionTitle(section)&&<h2>{sectionTitle(section)}</h2>}
            <ScratchCountdown date={data.countdownAt} label={data.weddingDate} foil={foil}/>
        </div>}/>;
}
