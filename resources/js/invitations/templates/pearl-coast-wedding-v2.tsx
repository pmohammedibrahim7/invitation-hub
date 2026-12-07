import PreviousLayout from './pearl-coast-wedding-v1';
import type {InvitationRenderData} from './renderer';

export default function Template(data:InvitationRenderData) {
    return <PreviousLayout {...data}/>;
}
