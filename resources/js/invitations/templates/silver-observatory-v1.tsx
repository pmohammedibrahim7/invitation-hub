import PaperMechanism from './engagement-paper/PaperMechanism';
import type {InvitationRenderData} from './renderer';
export default function Template(data:InvitationRenderData) {
    return <PaperMechanism design="silver" data={data}/>;
}
