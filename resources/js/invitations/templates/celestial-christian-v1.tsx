import type {InvitationRenderData} from './renderer';
import CinematicInvitation from './cinematic-v1/CinematicInvitation';

export default function Template(data: InvitationRenderData) {
    return <CinematicInvitation data={data} intro="celestial" collection="christian"/>;
}
