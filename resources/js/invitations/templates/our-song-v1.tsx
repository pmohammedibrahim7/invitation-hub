import AnniversaryLetter from './anniversary/AnniversaryLetter';
import type {InvitationRenderData} from './renderer';

export default function Template(data:InvitationRenderData) {
    return <AnniversaryLetter design="record" data={data}/>;
}
