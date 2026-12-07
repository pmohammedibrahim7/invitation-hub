import {Disc3, Ticket, Flower2} from 'lucide-react';

import type {InvitationRenderData} from '../renderer';
import PaperInvitation from '../engagement-paper/PaperInvitation';
import './letters.css';

const editions={
    record:{seal:Disc3,action:'Slide out our record'},
    rail:{seal:Ticket,action:'Pull the ticket strip'},
    vellum:{seal:Flower2,action:'Unpin the pressed flower'},
};

export default function AnniversaryLetter({design,data}:{design:keyof typeof editions;data:InvitationRenderData}){
    const {seal:Seal,action}=editions[design];
    const initials=[data.bride.trim()[0],data.groom.trim()[0]].join(' · ');
    const envelope=<span className="al-stage" aria-hidden="true"><span className="al-model">
        <span className="al-insert"><span>{initials}</span></span>
        {design==='record'?<span className="al-jacket"><Disc3/></span>
        :design==='rail'?<><span className="al-mail"/><span className="al-strip"><Ticket/></span></>
        :<><span className="al-pocket"/><span className="al-vellum"><Flower2/></span><span className="al-pin"/></>}
    </span></span>;
    return <PaperInvitation anniversary palette={design} data={data} cover={{seal:Seal,action,envelope,duration:1680}}/>;
}
