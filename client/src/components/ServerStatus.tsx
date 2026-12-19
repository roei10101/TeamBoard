// Small indicator that calls GET /api/health - proves the client <-> server <-> MySQL chain.
import { useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { HealthResponse } from '../types';

type State = 'loading' | 'ok' | 'no-db' | 'offline';

const LABELS: Record<State, string> = {
    loading: 'בודק חיבור לשרת…',
    ok: 'השרת ובסיס הנתונים מחוברים',
    'no-db': 'השרת פועל, אין חיבור לבסיס הנתונים',
    offline: 'אין חיבור לשרת',
};

export default function ServerStatus() {
    const [state, setState] = useState<State>('loading');

    useEffect(() => {
        let cancelled = false;
        api<HealthResponse>('/health')
            .then(() => !cancelled && setState('ok'))
            .catch((err: unknown) => {
                if (cancelled) return;
                // 503 = the API answered but MySQL did not
                setState(err instanceof ApiError && err.status === 503 ? 'no-db' : 'offline');
            });
        return () => {
            cancelled = true;
        };
    }, []);

    return <span className={`status status-${state}`}>● {LABELS[state]}</span>;
}
