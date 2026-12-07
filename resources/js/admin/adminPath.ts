export function adminPath(path = ''): string {
    return (globalThis.document?.getElementById('root')?.dataset.adminPath || '/admin') + path;
}

export function adminRecordRoute(pathname: string, resource: 'templates' | 'testimonials') {
    const prefix = adminPath('/'+resource+'/');
    const path = pathname.split(/[?#]/, 1)[0];
    if (!path.startsWith(prefix)) return {mode: 'list', id: null} as const;

    const record = path.slice(prefix.length).replace(/\/$/, '');
    if (record === 'new') return {mode: 'new', id: null} as const;

    const match = record.match(/^([1-9][0-9]{0,17})(?:\/(edit))?$/);
    return match ? {mode: match[2] ? 'edit' : 'view', id: match[1]} as const : {mode: 'list', id: null} as const;
}
