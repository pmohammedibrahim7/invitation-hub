import {KeepsakeInvitation} from './engagement-paper/KeepsakeInvitation';
import type {InvitationRenderData} from './renderer';
import './engagement-paper/paper-wedding.css';

export default function Template(data:InvitationRenderData) {
    return <KeepsakeInvitation wedding design="amber" data={data}/>;
}
