export type StudyTrend = 'up' | 'down' | 'flat';

export function studyTrend(today: number, yesterday: number): StudyTrend {
    if (today > yesterday) return 'up';
    if (today < yesterday) return 'down';
    return 'flat';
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
