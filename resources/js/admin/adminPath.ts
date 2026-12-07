export function adminPath(path = ''): string {
    return (globalThis.document?.getElementById('root')?.dataset.adminPath || '/admin') + path;
}
