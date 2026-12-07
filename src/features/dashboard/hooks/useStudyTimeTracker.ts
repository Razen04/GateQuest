import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '@/app/stores/useAuthStore';
import { useGoalStore } from '@/app/stores/useGoalStore';
import { supabase } from '@/shared/utils/supabaseClient';

const IDLE_MS = 2 * 60 * 1000;
const FLUSH_MS = 60 * 1000;
const TICK_MS = 1000;

/** Only these screens count as active study time. */
export function isStudyRoute(pathname: string): boolean {
    return (
        /^\/practice\/[^/]+\/[^/]+\/?$/.test(pathname) ||
        /^\/revision\/[^/]+\/[^/]+\/[^/]+\/?$/.test(pathname) ||
        /^\/topic-test\/[^/]+\/attempt\/?$/.test(pathname) ||
        /^\/mock-tests\/attempt\/[^/]+\/?$/.test(pathname)
    );
}

const dayKey = () =>
    new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(new Date());

const storageKey = (day: string) => `gatequest-study-time-${day}`;

const readSeconds = (day: string) => {
    try {
        return Math.max(0, Number(localStorage.getItem(storageKey(day))) || 0);
    } catch {
        return 0;
    }
};

/** Counts active time on study screens and sends a cumulative daily total. */
export function useStudyTimeTracker() {
    const user = useAuthStore((s) => s.user);
    const branchId = useGoalStore((s) => s.userGoal?.branch_id ?? null);
    const { pathname } = useLocation();

    useEffect(() => {
        if (!user || user.id === '1' || !isStudyRoute(pathname)) return;

        let day = dayKey();
        let seconds = readSeconds(day);
        let lastActivity = Date.now();

        const markActivity = () => {
            lastActivity = Date.now();
        };

        const flush = () => {
            if (seconds <= 0) return;
            void supabase
                .rpc('record_study_time', {
                    p_day: day,
                    p_branch_id: branchId ?? null,
                    p_seconds: Math.floor(seconds),
                })
                .then(({ error }) => {
                    if (error) {
                        console.warn('Study time sync failed:', error.message);
                    }
                });
        };

        const tick = () => {
            const nextDay = dayKey();
            if (nextDay !== day) {
                flush();
                day = nextDay;
                seconds = readSeconds(day);
                lastActivity = Date.now();
            }
            if (
                document.visibilityState === 'visible' &&
                Date.now() - lastActivity < IDLE_MS
            ) {
                seconds += 1;
                try {
                    localStorage.setItem(storageKey(day), String(seconds));
                } catch {
                    // Storage can be unavailable in private mode; tracking
                    // still works for the current page session.
                }
            }
        };

        const events: (keyof WindowEventMap)[] = [
            'pointerdown',
            'keydown',
            'scroll',
            'mousemove',
            'touchstart',
        ];
        events.forEach((event) => {
            window.addEventListener(event, markActivity, { passive: true });
        });
        document.addEventListener('visibilitychange', flush);
        window.addEventListener('pagehide', flush);

        const tickTimer = window.setInterval(tick, TICK_MS);
        const flushTimer = window.setInterval(flush, FLUSH_MS);

        return () => {
            window.clearInterval(tickTimer);
            window.clearInterval(flushTimer);
            events.forEach((event) => {
                window.removeEventListener(event, markActivity);
            });
            document.removeEventListener('visibilitychange', flush);
            window.removeEventListener('pagehide', flush);
            flush();
        };
    }, [user?.id, branchId, pathname]);
}
