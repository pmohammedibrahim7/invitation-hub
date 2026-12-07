import type { InvitationRenderData } from './renderer';
import ReferenceWedding from './classic-shared-v1/ReferenceWedding';
import markup from './tashiq-v1/layout.html?raw';
import './classic-shared-v1/bootstrap.css';
import './tashiq-v1/scoped.css';
import './tashiq-v1/fonts.css';
export default function Template(data: InvitationRenderData) { return <ReferenceWedding data={data} markup={markup} variant="tashiq-v1"/>; }

