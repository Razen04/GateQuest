/** "180 min" → "3h",  "90" → "1h 30m",  "45" → "45 min" */
export function formatDuration(seconds: number): string {
    const mins = Math.round(seconds / 60);
    if (mins < 60) return `${mins} min`;
    const h = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem ? `${h}h ${rem}m` : `${h}h`;
}

/** 604800 → "7d", 3600 → "1h", 65 → "1m 5s", 8 → "8s", null → "" */
export function formatCountdown(seconds: number | null): string {
    if (seconds == null) return '';
    if (seconds <= 0) return '0s';
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    const parts: string[] = [];
    if (d > 0) parts.push(`${d}d`);
    if (h > 0) parts.push(`${h}h`);
    if (m > 0) parts.push(`${m}m`);
    if (d === 0 && h === 0 && s > 0) parts.push(`${s}s`);
    return parts.join(' ') || '0s';
}

/**
 * Hybrid attempt time. Trust the wall clock when it agrees with the sum of
 * per-question timers within 25%; otherwise use the timers, capped at the
 * mock window. Must stay in sync with `public.effective_attempt_seconds`.
 */
export function effectiveAttemptSeconds(
    startedAt: string | null | undefined,
    completedAt: string | null | undefined,
    questionSeconds: number,
    windowSeconds: number
): number {
    const wallMs =
        startedAt && completedAt
            ? new Date(completedAt).getTime() - new Date(startedAt).getTime()
            : 0;
    const wall = Math.max(
        0,
        Number.isFinite(wallMs) ? Math.floor(wallMs / 1000) : 0
    );
    const raw = Math.max(0, Math.floor(questionSeconds || 0));
    const cap = Math.max(0, Math.floor(windowSeconds || 0));
    const qs = cap > 0 ? Math.min(raw, cap) : raw;

    if (qs <= 0) return wall;
    if (wall <= 0) return qs;
    if (Math.abs(wall - qs) <= Math.max(wall, qs) * 0.25) return wall;
    return qs;
}

/** ISO date → "Mar 14, 6:00 PM" (locale). Safe for bad input. */
export function formatDateTime(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

export const fmtNum = (n: number): string => {
    const abs = Math.abs(n);
    if (abs < 0.005) return '0.00';
    return n.toFixed(2);
};
