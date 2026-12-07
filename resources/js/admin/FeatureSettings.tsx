import { useEffect, useState } from 'react';
import { errorMessage, read, write } from './api';
import './feature-settings.css';

type Scope = 'global' | 'template' | 'invitation';
type Flag = {
    key: string; name: string; global: boolean; template: boolean | null; invitation: boolean | null;
    enabled: boolean; denied_by: Scope | null;
};

const scopeLabels = { global: 'global setting', template: 'template setting', invitation: 'invitation setting' };

export default function FeatureSettings({ scope, ownerId, featureKeys, excludeKeys }: { scope: Scope; ownerId?: number; featureKeys?: string[]; excludeKeys?: string[] }) {
    const [flags, setFlags] = useState<Flag[]>();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const owner = scope === 'global' ? '' : `${scope}s/${ownerId}/`;
    const endpoint = `/api/v1/admin/${owner}features`;

    useEffect(() => {
        let active = true;
        setFlags(undefined);
        setError('');
        void read<{ data: Flag[] }>(endpoint).then(result => {
            if (active) setFlags(result.data);
        }).catch(failure => {
            if (active) setError(errorMessage(failure));
        });
        return () => { active = false; };
    }, [endpoint]);

    async function save(flag: Flag, enabled: boolean | null) {
        setError('');
        setNotice('');
        setSaving(true);
        try {
            await write(`${endpoint}/${flag.key}`, 'PUT', { enabled });
            if (scope === 'global' && flag.key === 'card_invitations') {
                try { localStorage.setItem('studio-card-availability', String(Date.now())); } catch { /* Storage is optional. */ }
            }
            const { data } = await read<{ data: Flag[] }>(endpoint);
            setFlags(data);
            if(scope==='global')window.dispatchEvent(new Event('studio-features-changed'));
            setNotice(`${flag.name} setting saved.`);
        } catch (failure) {
            setError(errorMessage(failure));
        } finally {
            setSaving(false);
        }
    }

    return <div className="feature-settings">
        {error && <p className="message error" role="alert">{error}</p>}
        {notice && <p className="message success" role="status">{notice}</p>}
        {!flags && !error && <p role="status">Loading feature settings…</p>}
        {flags && <div className="table-scroll"><table aria-label="Feature flags">
            <thead><tr><th scope="col">Feature</th><th scope="col">Setting</th><th scope="col">Effective policy</th></tr></thead>
            <tbody>{flags.filter(flag => (scope==='global'||flag.key!=='card_invitations') && (!featureKeys || featureKeys.includes(flag.key)) && !excludeKeys?.includes(flag.key)).map(flag => {
                const local = flag[scope];
                const checked = local ?? flag.enabled;
                return <tr key={flag.key}>
                <th scope="row">{flag.name}</th>
                <td><div className="feature-controls">
                    <button type="button" role="switch" aria-checked={checked} aria-label={`${flag.name} setting`}
                        disabled={saving} onClick={() => void save(flag, !checked)}>
                        <span className="feature-track" aria-hidden="true" />{checked ? 'On' : 'Off'}
                    </button>
                    {scope !== 'global' && (local === null ? <small>Inherited</small> :
                        <button type="button" disabled={saving} aria-label={`Inherit ${flag.name} setting`}
                            onClick={() => void save(flag, null)}>Use inherited setting</button>)}
                </div></td>
                <td>{flag.denied_by ? `Disabled by ${scopeLabels[flag.denied_by]}` : 'Enabled'}</td>
            </tr>})}</tbody>
        </table></div>}
    </div>;
}
