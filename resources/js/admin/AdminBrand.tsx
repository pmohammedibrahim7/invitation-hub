import type {ReactNode} from 'react';

type Branding = {name: string; logo_url: string};

export default function AdminBrand({branding, mark, caption}: {branding?: Branding; mark: ReactNode; caption?: string}) {
    const fallback = document.getElementById('root')?.dataset;
    const name = branding?.name ?? fallback?.brandName ?? 'Invitation Hub';
    const logo = branding?.logo_url ?? fallback?.brandLogo;

    return logo ? <img className="admin-business-logo" src={logo} alt={name}/> : <>
        <span className="brand-mark" aria-hidden="true">{mark}</span>
        <span>{name}{caption && <small>{caption}</small>}</span>
    </>;
}
