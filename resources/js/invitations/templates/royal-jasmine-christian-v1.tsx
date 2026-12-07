import type { InvitationRenderData } from './renderer';
import RoyalWedding from './royal-jasmine/RoyalWedding';
export default function Template(data:InvitationRenderData) { return <RoyalWedding data={data} faith="christian"/>; }
