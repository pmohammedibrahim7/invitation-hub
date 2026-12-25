import type {InvitationRenderData} from './renderer';
import {CourtyardScene} from './courtyard-study-v3';
import './sunrise-courtyard.css';

export default function SunriseCourtyard(data: InvitationRenderData) {
    return <CourtyardScene data={data} faith="hindu"/>;
}
