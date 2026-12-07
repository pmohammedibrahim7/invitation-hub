import type { InvitationRenderData } from './renderer';
import StudioTemplate from './studio-shared/StudioTemplate';
import markup from './engagement-rings-v1/layout.html?raw';
import './engagement-rings-v1/scoped.css';
import './engagement-rings-v1/fonts.css';
export default function EngagementRings(data: InvitationRenderData) {
    return <StudioTemplate data={data} markup={markup} variant="engagement-rings-v1"/>;
}
