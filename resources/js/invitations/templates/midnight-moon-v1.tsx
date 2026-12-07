import type {InvitationRenderData} from './renderer';
import Atelier from './atelier-shared-v1/Atelier';
import './midnight-moon-v1/theme.css';
export default function Template(data:InvitationRenderData){return <Atelier data={data} design="midnight"/>}
