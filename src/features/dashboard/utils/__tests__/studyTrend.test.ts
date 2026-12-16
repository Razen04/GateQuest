import { describe, expect, it } from 'vitest';
import {
    STUDY_TREND_STROKE,
    STUDY_TREND_TEXT,
    studyDeltaText,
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

describe('studyDeltaText', () => {
    it('summarises the change against yesterday', () => {
        expect(studyDeltaText(120, 0, 'flat')).toBe('First day of tracking');
        expect(studyDeltaText(120, 120, 'flat')).toBe('Same as yesterday');
        expect(studyDeltaText(1800, 1200, 'up')).toBe(
            '↑ 10m · 50% vs yesterday'
        );
        expect(studyDeltaText(600, 1200, 'down')).toBe(
            '↓ 10m · 50% vs yesterday'
        );
    });
});
