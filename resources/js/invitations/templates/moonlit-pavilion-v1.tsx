import type { InvitationRenderData } from './renderer';
import Palace from './moonlit-pavilion-v1/Palace';
export default function Template(data: InvitationRenderData) {
    return <div className="moonlit-pavilion-v1"><Palace data={data} faith="muslim" /></div>;
}
