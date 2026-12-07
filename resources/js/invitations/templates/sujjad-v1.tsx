import type { InvitationRenderData } from './renderer';
import ReferenceWedding from './classic-shared-v1/ReferenceWedding';
import markup from './sujjad-v1/layout.html?raw';
import './sujjad-v1/scoped.css';
import './sujjad-v1/fonts.css';
export default function Template(data: InvitationRenderData) { return <ReferenceWedding data={data} markup={markup} variant="sujjad-v1"/>; }

