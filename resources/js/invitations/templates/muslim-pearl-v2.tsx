import type {InvitationRenderData} from './renderer';
import Edition from './edition-shared-v1/Edition';
export default function Template(data:InvitationRenderData){return <Edition key="pearl" data={data} design="pearl"/>}
