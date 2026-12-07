import type {InvitationRenderData} from './renderer';
import Atelier from './atelier-shared-v1/Atelier';
import './emerald-courtyard-v1/theme.css';
export default function Template(data:InvitationRenderData){return <Atelier data={data} design="emerald"/>}
