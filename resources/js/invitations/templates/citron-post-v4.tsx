import PaperInvitation from './engagement-paper/PaperInvitation';
import type {InvitationRenderData} from './renderer';
export default function Template(data:InvitationRenderData) {
    return <PaperInvitation palette="porcelain" data={data}/>;
}
