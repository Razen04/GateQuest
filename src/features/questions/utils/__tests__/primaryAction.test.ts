import { describe, expect, it } from 'vitest';
import { getPrimaryQuestionAction } from '../primaryAction';

const base = { showAnswer: false, canSubmit: true, canShowAnswer: true };

describe('getPrimaryQuestionAction', () => {
    it('checks when a selection exists before answering', () => {
        expect(getPrimaryQuestionAction({ ...base, hasSelection: true })).toBe(
            'check'
        );
    });

    it('shows the answer when nothing is selected', () => {
        expect(getPrimaryQuestionAction({ ...base, hasSelection: false })).toBe(
            'show-answer'
        );
    });

    it('shows explanation once answered', () => {
        expect(
            getPrimaryQuestionAction({
                ...base,
                showAnswer: true,
                hasSelection: true,
            })
        ).toBe('explanation');
    });
});
