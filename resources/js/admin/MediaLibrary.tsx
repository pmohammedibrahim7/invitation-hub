import { useEffect, useRef, useState, type FormEvent } from 'react';
import { errorMessage, read, upload, write } from './api';

export type MediaKind = 'image' | 'audio' | 'video';
export type Asset = { public_id: string; label: string; kind: MediaKind; status: 'pending' | 'ready' | 'failed' | 'deleting' };
export type AssetPage = { data: Asset[]; meta: { page: number; last_page: number } };
export const mediaEndpoint = '/api/v1/admin/media';

const status = { pending: 'Processing', ready: 'Ready', failed: 'Failed', deleting: 'Deleting' };

export function assetUrl(asset: Asset, variant: 'main' | 'thumb' | 'poster' = 'main'): string {
    return `${mediaEndpoint}/${asset.public_id}/${variant}`;
}

export default function MediaLibrary() {
    const [page, setPage] = useState(1);
    const [kind, setKind] = useState('');
    const [refresh, setRefresh] = useState(0);
    const [result, setResult] = useState<AssetPage>();
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const [deletion, setDeletion] = useState<Asset>();
    const form = useRef<HTMLFormElement>(null);

    useEffect(() => {
        let active = true;
        let poll: number | undefined;
        const query = new URLSearchParams({ page: String(page) });
        if (kind) query.set('kind', kind);
        void read<AssetPage>(`${mediaEndpoint}?${query}`).then(value => {
            if (!active) return;
            if (page > value.meta.last_page) {
                setPage(value.meta.last_page);
                return;
            }
            setResult(value);
            if (value.data.some(asset => asset.status === 'pending')) {
                poll = window.setTimeout(() => setRefresh(count => count + 1), 4000);
            }
        }).catch(failure => { if (active) setError(errorMessage(failure)); });
        return () => { active = false; window.clearTimeout(poll); };
    }, [page, kind, refresh]);

    async function perform(action: () => Promise<void>) {
        setBusy(true);
        setError('');
        setNotice('');
        try {
            await action();
            setRefresh(count => count + 1);
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setBusy(false);
        }
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        void perform(async () => {
            await upload<{ data: Asset }>(mediaEndpoint, fields);
            setKind('');
            setPage(1);
            form.current?.reset();
            setNotice('Upload received and queued for processing.');
        });
    }

    return <>
        {error && <p className="message error" role="alert">{error}</p>}
        {notice && <p className="message success" role="status">{notice}</p>}
        <section className="panel form-panel">
            <h2>Upload media</h2>
            <form noValidate onSubmit={submit} ref={form} encType="multipart/form-data"><fieldset disabled={busy}>
                <label>Asset label<input name="label" data-required="true" maxLength={160} /></label>
                <label>Media file<input name="file" type="file" accept=".jpg,.jpeg,.png,.webp,.mp3,.wav,.m4a,.ogg,.mp4,.mov,.webm" data-required="true" /></label>
                <p className="muted">Images up to 10 MiB, audio up to 24 MiB, video up to 410 MiB.</p>
                <button type="submit" className="primary">Upload file</button>
            </fieldset></form>
        </section>
        <section className="panel lead-state">
            <div className="section-header">
                <div className="lead-filter">
                    <label htmlFor="media-kind">Filter by type</label>
                    <select id="media-kind" value={kind} onChange={event => { setKind(event.target.value); setPage(1); }}>
                        <option value="">All types</option><option value="image">Images</option><option value="audio">Audio</option><option value="video">Video</option>
                    </select>
                </div>
                <button type="button" className="secondary" onClick={() => setRefresh(count => count + 1)}>Refresh library</button>
            </div>
            {!result && !error && <p className="lead-state" role="status">Loading media…</p>}
            {result && (result.data.length === 0 ? <p className="lead-state muted">No media in this view.</p> : <div className="table-scroll">
                <table aria-label="Media assets"><thead><tr><th scope="col">Asset</th><th scope="col">Type</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
                    <tbody>{result.data.map(asset => <tr key={asset.public_id}>
                        <th scope="row">{asset.label}</th><td>{asset.kind}</td><td>{status[asset.status]}</td>
                        <td><div className="form-actions">
                            {asset.status === 'ready' && <a target="_blank" rel="noreferrer" href={assetUrl(asset)}>Preview file<span className="sr-only"> {asset.label}</span></a>}
                            {asset.status === 'failed' && <button type="button" className="link-button" disabled={busy} onClick={() => void perform(async () => {
                                await write(`${mediaEndpoint}/${asset.public_id}/retry`, 'POST');
                                setNotice('Processing queued again.');
                            })}>Retry<span className="sr-only"> {asset.label}</span></button>}
                            {asset.status !== 'pending' && <button type="button" className="link-button danger" disabled={busy} onClick={() => setDeletion(asset)}>
                                Delete<span className="sr-only"> {asset.label}</span>
                            </button>}
                        </div></td>
                    </tr>)}</tbody>
                </table>
            </div>)}
            {result && result.meta.last_page > 1 && <div className="lead-pagination">
                <button type="button" className="secondary" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button>
                <span>Page {page} of {result.meta.last_page}</span>
                <button type="button" className="secondary" disabled={page >= result.meta.last_page} onClick={() => setPage(value => value + 1)}>Next</button>
            </div>}
        </section>
        {deletion && <section className="panel form-panel">
            <h2>Delete {deletion.label}?</h2>
            <div className="form-actions">
                <button type="button" disabled={busy} className="primary destructive" onClick={() => void perform(async () => {
                    await write(`${mediaEndpoint}/${deletion.public_id}`, 'DELETE');
                    setDeletion(undefined);
                    setNotice('Media deleted.');
                })}>Confirm media deletion</button>
                <button type="button" disabled={busy} className="secondary" onClick={() => setDeletion(undefined)}>Cancel</button>
            </div>
        </section>}
    </>;
}
