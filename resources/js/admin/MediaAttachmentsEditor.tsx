import { adminPath } from './adminPath';
import { useEffect, useState } from 'react';
import { errorMessage, read, write } from './api';
import { assetUrl, mediaEndpoint, type Asset, type AssetPage, type MediaKind } from './MediaLibrary';

const invitationSlots = {
    couple: { label: 'Couple photos', kind: 'image', multiple: true },
    gallery: { label: 'Gallery photos', kind: 'image', multiple: true },
    music: { label: 'Music', kind: 'audio', multiple: false },
    video: { label: 'Video', kind: 'video', multiple: false },
    social: { label: 'Social preview image', kind: 'image', multiple: false },
} as const;
const templateSlots = {
    thumbnail: { label: 'Thumbnail', kind: 'image', multiple: false },
    preview: { label: 'Preview image', kind: 'image', multiple: false },
} as const;

type Slots = Record<string, { label: string; kind: MediaKind; multiple: boolean }>;
type Attachments = { data: Record<string, Asset[]>; revision?: number };

export default function MediaAttachmentsEditor({ owner, id, onRevision }: {
    owner: 'invitation' | 'template';
    id: number;
    onRevision?: (revision: number) => void;
}) {
    const definitions: Slots = owner === 'invitation' ? invitationSlots : templateSlots;
    const endpoint = `/api/v1/admin/${owner}s/${id}/media`;
    const [slot, setSlot] = useState(owner === 'invitation' ? 'couple' : 'thumbnail');
    const [saved, setSaved] = useState<Attachments>();
    const [picks, setPicks] = useState<Asset[]>([]);
    const [choices, setChoices] = useState<AssetPage>();
    const [page, setPage] = useState(1);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [refresh, setRefresh] = useState(0);
    const definition = definitions[slot];

    useEffect(() => {
        let active = true;
        setSaved(undefined);
        void read<Attachments>(endpoint).then(result => {
            if (active) setSaved(result);
        }).catch(failure => { if (active) setError(errorMessage(failure)); });
        return () => { active = false; };
    }, [endpoint, refresh]);

    useEffect(() => {
        setPicks(saved?.data[slot] ?? []);
    }, [saved, slot]);

    useEffect(() => {
        let active = true;
        setChoices(undefined);
        void read<AssetPage>(`${mediaEndpoint}?status=ready&kind=${definition.kind}&page=${page}`).then(result => {
            if (active) setChoices(result);
        }).catch(failure => { if (active) setError(errorMessage(failure)); });
        return () => { active = false; };
    }, [definition.kind, page, refresh]);

    function move(index: number, direction: -1 | 1) {
        const next = [...picks];
        [next[index], next[index + direction]] = [next[index + direction], next[index]];
        setPicks(next);
    }

    async function save() {
        if (!saved) return;
        setBusy(true);
        setError('');
        setNotice('');
        try {
            const result = await write<Attachments>(`${endpoint}/${slot}`, 'PUT', {
                assets: picks.map(asset => asset.public_id), revision: saved.revision,
            });
            setSaved(result);
            if (result.revision !== undefined) onRevision?.(result.revision);
            setNotice('Media attachments saved.');
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    return <div className="lead-state">
        {error && <p className="message error" role="alert">{error}</p>}
        {notice && <p className="message success" role="status">{notice}</p>}
        {!saved && !error && <p role="status">Loading media attachments…</p>}
        <div className="form-actions">
            <div className="lead-filter">
                <label htmlFor="attachment-slot">Media placement</label>
                <select id="attachment-slot" value={slot} disabled={busy} onChange={event => {
                    setSlot(event.target.value); setPage(1); setNotice(''); setError('');
                }}>
                    {Object.entries(definitions).map(([key, placement]) => <option key={key} value={key}>{placement.label}</option>)}
                </select>
            </div>
            <button type="button" className="secondary" disabled={busy} onClick={() => {
                setError(''); setNotice(''); setPage(1); setRefresh(value => value + 1);
            }}>Reload attachments</button>
        </div>
        {saved && <>
            {slot === 'social' && <p className="muted lead-state">The image appears when the invitation uses a custom social preview.</p>}
            {picks.length === 0 ? <p className="muted lead-state">No assets selected.</p> : <ol className="media-picks">
                {picks.map((asset, index) => <li key={asset.public_id}>
                    <div className="form-actions">
                        {asset.kind === 'image' && <img width="64" height="48" alt="" loading="lazy" src={assetUrl(asset, 'thumb')} />}
                        <a target="_blank" rel="noreferrer" href={assetUrl(asset)}>{asset.label}</a>
                        {definition.multiple && <>
                            <button type="button" className="link-button" disabled={busy || index === 0} onClick={() => move(index, -1)}>Move {asset.label} up</button>
                            <button type="button" className="link-button" disabled={busy || index === picks.length - 1} onClick={() => move(index, 1)}>Move {asset.label} down</button>
                        </>}
                        <button type="button" className="link-button danger" disabled={busy} onClick={() => setPicks(current =>
                            current.filter(item => item.public_id !== asset.public_id))}>Remove {asset.label}</button>
                    </div>
                </li>)}
            </ol>}
            <h3>Ready library assets</h3>
            {choices && (choices.data.length === 0 ? <p className="muted">No ready media of this type.</p> : <ul className="media-picks">
                {choices.data.map(asset => <li key={asset.public_id}><button type="button" className="link-button"
                    disabled={busy || picks.some(item => item.public_id === asset.public_id)}
                    onClick={() => setPicks(current => definition.multiple ? [...current, asset] : [asset])}>Select {asset.label}</button></li>)}
            </ul>)}
            {choices && choices.meta.last_page > 1 && <div className="lead-pagination">
                <button type="button" className="secondary" disabled={busy || page <= 1} onClick={() => setPage(value => value - 1)}>Previous assets</button>
                <span>Page {page} of {choices.meta.last_page}</span>
                <button type="button" className="secondary" disabled={busy || page >= choices.meta.last_page} onClick={() => setPage(value => value + 1)}>Next assets</button>
            </div>}
            <div className="form-actions lead-state">
                <button type="button" className="primary" disabled={busy} onClick={() => void save()}>Save attachments</button>
                <a href={adminPath('/media')}>Open media library</a>
            </div>
        </>}
    </div>;
}
