import PaperMechanism from './engagement-paper/PaperMechanism';
import type {InvitationRenderData} from './renderer';
import './engagement-paper/paper-wedding.css';

export default function Template(data:InvitationRenderData) {
    return <PaperMechanism wedding design="ginkgo" data={data}/>;
}
