import Anniversary from './anniversary/Anniversary';
import type {InvitationRenderData} from './renderer';

export default function Template(data:InvitationRenderData) {
    return <Anniversary design="locket" data={data}/>;
}
