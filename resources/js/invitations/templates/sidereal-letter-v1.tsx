import EngagementInvitation from './engagement/EngagementInvitation';
import type { InvitationRenderData } from './renderer';

export default function Template(data: InvitationRenderData) {
    return <EngagementInvitation design="orbit" data={data} />;
}
