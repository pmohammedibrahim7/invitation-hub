import PavilionInvitation from './engagement-paper/PavilionInvitation';
import type {InvitationRenderData} from './renderer';

export default function Template(data:InvitationRenderData) {
    return <PavilionInvitation design="conservatory" data={data}/>;
}
