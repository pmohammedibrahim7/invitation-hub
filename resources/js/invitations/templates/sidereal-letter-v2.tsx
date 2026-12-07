import Celebration from './engagement-edition/Celebration';
import type {InvitationRenderData} from './renderer';

export default function Template(data:InvitationRenderData) {
    return <Celebration edition="portrait" data={data}/>;
}
