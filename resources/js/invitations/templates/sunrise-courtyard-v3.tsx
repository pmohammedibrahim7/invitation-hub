import type {InvitationRenderData} from './renderer';
import {CourtyardMotion} from './CourtyardMotion';
import './sunrise-courtyard.css';
import './courtyard-names.css';

export default function WeddingInvitation(data: InvitationRenderData) {
    return <CourtyardMotion data={data} faith="hindu"/>;
}
