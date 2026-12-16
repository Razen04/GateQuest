import { describe, expect, it } from 'vitest';
import { isRequestedQuestionMissing } from '../questionAvailability';

const questions = [{ id: 'q1' }, { id: 'q2' }];

describe('isRequestedQuestionMissing', () => {
    it('is false without a requested id or while loading', () => {
        expect(isRequestedQuestionMissing(undefined, questions, false)).toBe(
            false
        );
        expect(isRequestedQuestionMissing('missing', questions, true)).toBe(
            false
        );
    });

    it('is false when the question is in the available pool', () => {
        expect(isRequestedQuestionMissing('q2', questions, false)).toBe(false);
    });

    it('is true for an unavailable question', () => {
        expect(isRequestedQuestionMissing('q9', questions, false)).toBe(true);
        expect(isRequestedQuestionMissing('q9', [], false)).toBe(true);
    });
});
