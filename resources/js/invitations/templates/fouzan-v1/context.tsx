import { createContext, useContext } from 'react';
import type { InvitationRenderData } from '../renderer';

export const InvitationContext = createContext<InvitationRenderData>({ bride: '', groom: '', weddingDate: '' });
export const useInvitation = () => useContext(InvitationContext);
export const initials = (data: InvitationRenderData) => `${data.groom.trim().charAt(0)}&${data.bride.trim().charAt(0)}`;
export function sectionText(data: InvitationRenderData, type: string, field: string): string {
    const value = data.sections?.find(section => section.type === type)?.payload[field];
    return typeof value === 'string' ? value : '';
}
