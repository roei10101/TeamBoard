// Thin wrapper around fetch for the TeamBoard API.
// - Prefixes /api and sends/receives JSON
// - Adds the JWT from localStorage when there is one
// - Throws ApiError with the HTTP status and the server's message

const TOKEN_KEY = 'teamboard_token';

export class ApiError extends Error {
    status: number;
    errors: string[];

    constructor(status: number, message: string, errors: string[] = []) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.errors = errors;
    }
}

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token: string | null) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
};

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    const token = getToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);

    let res: Response;
    try {
        res = await fetch(`/api${path}`, { ...options, headers });
    } catch {
        throw new ApiError(0, 'אין חיבור לשרת');
    }

    if (res.status === 204) return undefined as T;

    const data = await res.json().catch(() => null);
    if (!res.ok) {
        // Server format: { error: "..." } or, for validation, { errors: ["...", ...] }
        const errors: string[] = data?.errors ?? [];
        throw new ApiError(res.status, data?.error ?? errors[0] ?? res.statusText, errors);
    }
    return data as T;
}
