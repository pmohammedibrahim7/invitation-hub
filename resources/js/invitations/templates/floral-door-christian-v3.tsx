import type { InvitationRenderData } from './renderer';
import StitchInvitation from './stitch-v2/StitchInvitation';
import layout from './stitch-v2/floral-door.html?raw';
import './stitch-v2/floral-door.css';

export default function Template(data: InvitationRenderData) {
    return <StitchInvitation eventMaps data={data} layout={layout} theme="floral-door" collection="christian"/>;
}
