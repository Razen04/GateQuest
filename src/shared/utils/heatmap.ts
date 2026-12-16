import { formatDuration } from '@/features/topic-test/utils/mockFormat';
import type { Heatmap } from '@/shared/types/Stats';

export interface HeatmapDay {
    day: string;
    questions: number;
    seconds: number | null;
}

export interface HeatmapLevelDay extends HeatmapDay {
    level: number;
}

/** Accepts both the new { questions, seconds } shape and legacy numeric data. */
export function readHeatmapDay(raw: unknown): {
    questions: number;
    seconds: number | null;
} {
    if (typeof raw === 'number') {
        return { questions: Math.max(0, raw), seconds: null };
    }
    if (!raw || typeof raw !== 'object') {
        return { questions: 0, seconds: null };
    }
    const entry = raw as Record<string, unknown>;
    return {
        questions: Math.max(0, Number(entry.questions) || 0),
        seconds:
            entry.seconds == null
                ? null
                : Math.max(0, Number(entry.seconds) || 0),
    };
}

export function heatmapDays(heatmap: Heatmap | null | undefined): HeatmapDay[] {
    return Object.entries(heatmap?.data ?? {}).map(([day, raw]) => ({
        day,
        ...readHeatmapDay(raw),
    }));
}

/** Equal-weight blend of questions and time, each normalized by its own max. */
export function heatmapLevels(days: HeatmapDay[]): HeatmapLevelDay[] {
    const maxQuestions = Math.max(1, ...days.map((d) => d.questions));
    const maxSeconds = Math.max(1, ...days.map((d) => d.seconds ?? 0));

    return days.map((day) => {
        const questionsPart = day.questions / maxQuestions;
        const timePart = (day.seconds ?? 0) / maxSeconds;
        const score = Math.min(1, 0.5 * questionsPart + 0.5 * timePart);

        let level = 0;
        if (score > 0.8) level = 5;
        else if (score > 0.6) level = 4;
        else if (score > 0.4) level = 3;
        else if (score > 0.2) level = 2;
        else if (score > 0) level = 1;

        return { ...day, level };
    });
}

/** `NA` for days before study-time tracking existed. */
export function formatHeatmapTime(seconds: number | null): string {
    if (seconds == null) return 'NA';
    return formatDuration(seconds);
}
