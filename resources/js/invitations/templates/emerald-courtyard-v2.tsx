import type { InvitationRenderData } from './renderer';
import Atelier from './emerald-courtyard-v2/Atelier';
export default function Template(data: InvitationRenderData) {
    return <div className="emerald-courtyard-v2"><Atelier data={data} design="emerald" /></div>;
}
