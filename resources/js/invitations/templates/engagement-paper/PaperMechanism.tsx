import {Cherry,Leaf,Star} from 'lucide-react';
import type {InvitationRenderData} from '../renderer';
import PaperInvitation from './PaperInvitation';
import './mechanisms.css';

const themes={
    cherry:{seal:Cherry,action:'Slip off the brass band'},
    ginkgo:{seal:Leaf,action:'Unfold the concertina'},
    silver:{seal:Star,action:'Turn the silver dial'},
};

export default function PaperMechanism({design,data,wedding=false}:{design:keyof typeof themes;data:InvitationRenderData;wedding?:boolean}){
    const {seal:Seal,action}=themes[design];
    const envelope=<span aria-hidden="true" className="pm-stage"><span className="pm-model">
        <span className="pm-page"><Seal/>{data.bride.trim()[0]} &amp; {data.groom.trim()[0]}</span>
        {design==='cherry'?<><i className="pm-wrap"/><i className="pm-band"><Cherry/></i></>
        :design==='ginkgo'?<span className="pm-leaf"><i><b><Leaf/></b></i></span>
        :<><i className="pm-mask"/><i className="pm-wheel"><Star/></i></>}
    </span></span>;
    return <PaperInvitation wedding={wedding} palette={design} data={data} cover={{seal:Seal,action,envelope,duration:1550}}/>;
}
