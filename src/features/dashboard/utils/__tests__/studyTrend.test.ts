import { describe, expect, it } from 'vitest';
import {
    STUDY_TREND_STROKE,
    STUDY_TREND_TEXT,
    studyTrend,
} from '../studyTrend';

describe('studyTrend', () => {
    it('classifies the day-over-day change', () => {
        expect(studyTrend(120, 60)).toBe('up');
        expect(studyTrend(60, 120)).toBe('down');
        expect(studyTrend(90, 90)).toBe('flat');
    });

    it('has a distinct color for each trend', () => {
        expect(STUDY_TREND_STROKE.up).not.toBe(STUDY_TREND_STROKE.down);
        expect(STUDY_TREND_STROKE.down).not.toBe(STUDY_TREND_STROKE.flat);
        expect(STUDY_TREND_TEXT.up).toBe('text-emerald-500');
        expect(STUDY_TREND_TEXT.down).toBe('text-red-500');
        expect(STUDY_TREND_TEXT.flat).toBe('text-blue-500');
    });
});
