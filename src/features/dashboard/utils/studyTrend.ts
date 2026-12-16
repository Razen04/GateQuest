import { formatCountdown } from '@/features/topic-test/utils/mockFormat';

export type StudyTrend = 'up' | 'down' | 'flat';

export function studyTrend(today: number, yesterday: number): StudyTrend {
    if (today > yesterday) return 'up';
    if (today < yesterday) return 'down';
    return 'flat';
}

/** Compact day-over-day summary shared by the desktop card and mobile strip. */
export function studyDeltaText(
    today: number,
    yesterday: number,
    trend: StudyTrend
): string {
    if (yesterday === 0) return 'First day of tracking';
    if (trend === 'flat') return 'Same as yesterday';
    const pct = Math.round((Math.abs(today - yesterday) / yesterday) * 100);
    return `${trend === 'up' ? '↑' : '↓'} ${formatCountdown(Math.abs(today - yesterday))} · ${pct}% vs yesterday`;
}

export const STUDY_TREND_STROKE: Record<StudyTrend, string> = {
    up: '#22c55e',
    down: '#ef4444',
    flat: '#3b82f6',
};

export const STUDY_TREND_TEXT: Record<StudyTrend, string> = {
    up: 'text-emerald-500',
    down: 'text-red-500',
    flat: 'text-blue-500',
};
