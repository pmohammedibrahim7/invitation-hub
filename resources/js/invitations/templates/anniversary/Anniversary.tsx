import {BookHeart,Heart,Hourglass} from 'lucide-react';
import PaperInvitation from '../engagement-paper/PaperInvitation';
import type {InvitationRenderData} from '../renderer';
import './anniversary.css';

const designs={
    album:{seal:BookHeart,action:'Open our memory album'},
    locket:{seal:Heart,action:'Unlatch the locket'},
    capsule:{seal:Hourglass,action:'Unseal the time capsule'},
};

export default function Anniversary({design,data}:{design:keyof typeof designs;data:InvitationRenderData}){
    const {seal:Seal,action}=designs[design];
    const initials=[data.bride.trim()[0],data.groom.trim()[0]].join(' · ');
    const envelope=<span className="an-stage" aria-hidden="true"><span className="an-object">
        <span className="an-letter"><Seal/>{initials}</span>
        {design==='album'?<><i className="an-page"/><i className="an-cover"><BookHeart/></i></>
        :design==='locket'?<><i className="an-loop"/><i className="an-medal"><Heart/></i><i className="an-catch"/></>
        :<><i className="an-tube"><Hourglass/></i><i className="an-cap"/></>}
    </span></span>;
    return <PaperInvitation anniversary palette={design} data={data} cover={{action,seal:Seal,envelope,duration:1580}}/>;
}
