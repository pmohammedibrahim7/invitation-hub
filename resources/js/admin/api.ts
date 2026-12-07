import {submissionForm,showServerErrors} from '../validation/forms';
import type {FieldErrors} from '../validation/rules';
export class ApiError extends Error {
    constructor(public status: number, message: string, public fields:FieldErrors={}) {
        super(message);
    }
}

export function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'The request could not be completed.';
}

async function send<T>(url: string, options?: RequestInit, form?:HTMLFormElement): Promise<T> {
    if(!url.startsWith('/')||url.startsWith('//')||/[\\\x00-\x20]/.test(url))throw new ApiError(400,'Only same-origin application requests are allowed.');
    const response = await fetch(url, {
        credentials: 'same-origin',
        ...options,
        headers: { Accept: 'application/json', ...options?.headers },
    });

    if (response.status === 204 || (response.ok && !response.headers.get('content-type')?.includes('json'))) {
        return undefined as T;
    }

    const body = await response.json().catch(() => null);
    if (!response.ok) {
        const fields:FieldErrors=Object.fromEntries(Object.entries(body?.errors??{}).filter((entry):entry is [string,string[]]=>Array.isArray(entry[1])&&entry[1].every(v=>typeof v==='string')));
        if(response.status===422&&form&&typeof requestAnimationFrame==='function')requestAnimationFrame(()=>showServerErrors(form,fields));
        const validation = Object.values(fields).flat()[0];
        throw new ApiError(response.status, typeof validation === 'string'
            ? validation
            : body?.message ?? 'The request could not be completed.',fields);
    }

    return body as T;
}

export const read = <T>(url: string) => send<T>(url);

export async function write<T = void>(url: string, method: string, payload?: object): Promise<T> {
    const formContext=submissionForm();
    const { data } = await read<{ data: { token: string } }>('/api/v1/csrf-token');
    return send<T>(url, {
        method,
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': data.token,
        },
        body: payload ? JSON.stringify(payload) : undefined,
    },formContext);
}

export async function upload<T>(url: string, form: FormData): Promise<T> {
    const formContext=submissionForm();
    const { data } = await read<{ data: { token: string } }>('/api/v1/csrf-token');
    return send<T>(url, { method: 'POST', headers: { 'X-CSRF-TOKEN': data.token }, body: form },formContext);
}
