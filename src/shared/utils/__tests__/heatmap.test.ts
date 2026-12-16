import { describe, expect, it } from 'vitest';
import { formatHeatmapTime, heatmapLevels, readHeatmapDay } from '../heatmap';

describe('readHeatmapDay', () => {
    it('reads the new shape', () => {
        expect(readHeatmapDay({ questions: 4, seconds: 1800 })).toEqual({
            questions: 4,
            seconds: 1800,
        });
    });

    it('keeps NA seconds distinct from zero', () => {
        expect(readHeatmapDay({ questions: 4, seconds: null })).toEqual({
            questions: 4,
            seconds: null,
        });
    });

    it('falls back to questions-only for legacy numeric data', () => {
        expect(readHeatmapDay(3)).toEqual({ questions: 3, seconds: null });
    });
});

describe('heatmapLevels', () => {
    const days = [
        { day: 'both', questions: 10, seconds: 3600 },
        { day: 'questions', questions: 10, seconds: 0 },
        { day: 'time', questions: 0, seconds: 3600 },
        { day: 'na', questions: 0, seconds: null },
        { day: 'empty', questions: 0, seconds: 0 },
    ];

    it('blends both metrics with equal weight', () => {
        const levels = Object.fromEntries(
            heatmapLevels(days).map((d) => [d.day, d.level])
        );
        expect(levels).toEqual({
            both: 5,
            questions: 3,
            time: 3,
            na: 0,
            empty: 0,
        });
    });

    it('does not divide by zero when every day is empty', () => {
        expect(
            heatmapLevels([{ day: 'x', questions: 0, seconds: null }])[0]?.level
        ).toBe(0);
    });
});

describe('formatHeatmapTime', () => {
    it('renders NA, zero and readable durations', () => {
        expect(formatHeatmapTime(null)).toBe('NA');
        expect(formatHeatmapTime(0)).toBe('0 min');
        expect(formatHeatmapTime(1800)).toBe('30 min');
        expect(formatHeatmapTime(3600)).toBe('1h');
    });
});
