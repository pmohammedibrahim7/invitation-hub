import {KeepsakeInvitation} from './engagement-paper/KeepsakeInvitation';
import type {InvitationRenderData} from './renderer';

export default function Template(data:InvitationRenderData) {
    return <KeepsakeInvitation design="orchid" data={data}/>;
}
