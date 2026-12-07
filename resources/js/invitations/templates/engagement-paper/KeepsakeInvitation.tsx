import {Citrus,Shell,Flower2} from 'lucide-react';
import PaperInvitation from './PaperInvitation';
import type {InvitationRenderData} from '../renderer';
import './keepsakes.css';

const keepsakes={
    amber:{seal:Citrus,action:'Pull the satin tab'},
    orchid:{seal:Flower2,action:'Lift the brass clasp'},
    tide:{seal:Shell,action:'Release the pearl seal'},
};

export function KeepsakeInvitation({design,data,wedding=false}:{design:keyof typeof keepsakes;data:InvitationRenderData;wedding?:boolean}){
    const {seal:Seal,action}=keepsakes[design];
    const initials=[data.bride.trim()[0],data.groom.trim()[0]].join(' · ');
    const envelope=<span className="ks-scene" aria-hidden="true"><span className="ks-object">
        <span className="ks-card"><Seal/>{initials}</span>
        {design==='amber'?<><span className="ks-sleeve"><Citrus/></span><span className="ks-tab"/></>
        :design==='orchid'?<><span className="ks-wallet"><Flower2/></span><span className="ks-lock"/></>
        :<><span className="ks-lobe ks-a"/><span className="ks-lobe ks-b"/><span className="ks-lobe ks-c"/><span className="ks-pearl"/></>}
    </span></span>;
    return <PaperInvitation wedding={wedding} palette={design} data={data} cover={{seal:Seal,action,envelope,duration:1500}}/>;
}
