import type {InvitationRenderData} from './renderer';
import {CourtyardScene} from './courtyard-study-v3';
import './sunrise-courtyard.css';
import './courtyard-names.css';

export default function WeddingInvitation(data: InvitationRenderData) {
    return <CourtyardScene data={data} faith="hindu" revealNames/>;
}
