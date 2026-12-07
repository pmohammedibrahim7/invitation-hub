import type { InvitationRenderData } from './renderer';
import StudioTemplate from './studio-shared/StudioTemplate';
import markup from './nikah-storybook-v1/layout.html?raw';
import './nikah-storybook-v1/scoped.css';
import './nikah-storybook-v1/fonts.css';
export default function NikahStorybook(data: InvitationRenderData) {
    return <StudioTemplate data={data} markup={markup} variant="nikah-storybook-v1"/>;
}
