import { describe, expect, it } from 'vitest';
import { isStudyRoute } from '../useStudyTimeTracker';

describe('isStudyRoute', () => {
    it('counts question practice and tests', () => {
        expect(isStudyRoute('/practice/cs/q1')).toBe(true);
        expect(isStudyRoute('/revision/r1/cs/q1')).toBe(true);
        expect(isStudyRoute('/topic-test/test-1/attempt')).toBe(true);
        expect(isStudyRoute('/mock-tests/attempt/test-1')).toBe(true);
    });

    it('ignores hubs, results, review and other pages', () => {
        expect(isStudyRoute('/practice')).toBe(false);
        expect(isStudyRoute('/revision')).toBe(false);
        expect(isStudyRoute('/topic-test-result/test-1')).toBe(false);
        expect(isStudyRoute('/topic-test-review/test-1/0')).toBe(false);
        expect(isStudyRoute('/mock-tests/mock-1/leaderboard')).toBe(false);
        expect(isStudyRoute('/dashboard')).toBe(false);
    });
});
