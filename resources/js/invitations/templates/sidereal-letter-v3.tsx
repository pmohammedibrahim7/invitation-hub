import RoyalEngagement from './royal-engagement/RoyalEngagement';
import type {InvitationRenderData} from './renderer';

export default function Template(data:InvitationRenderData) {
    return <RoyalEngagement design="astral" data={data} />;
}
