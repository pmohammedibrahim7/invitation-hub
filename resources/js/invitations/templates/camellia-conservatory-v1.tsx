import type {InvitationRenderData} from './renderer';
import Botanical from './botanical-shared-v1/Botanical';
export default function Template(data:InvitationRenderData){return <Botanical data={data} faith="christian"/>}
