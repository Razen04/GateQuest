import { describe, expect, it } from 'vitest';
import type { Question } from '@/shared/types/storage';
import {
    getQuestionSourceLabel,
    isMockQuestion,
    parseNumericalInput,
} from '../questionUtils';

const makeQuestion = (overrides: Partial<Question> = {}): Question =>
    ({
        year: 2026,
        metadata: {
            exam: 'gate',
            set: 'CS',
            paperType: 'mock',
            language: 'English',
        },
        ...overrides,
    }) as Question;

describe('parseNumericalInput', () => {
    it('returns null when the NAT field is cleared', () => {
        expect(parseNumericalInput('')).toBeNull();
        expect(parseNumericalInput('   ')).toBeNull();
    });

    it('parses valid numbers and rejects invalid input', () => {
        expect(parseNumericalInput('3')).toBe(3);
        expect(parseNumericalInput('-1.5')).toBe(-1.5);
        expect(parseNumericalInput('abc')).toBeNull();
    });
});

describe('isMockQuestion', () => {
    it('detects the mock paper type case-insensitively', () => {
        expect(isMockQuestion(makeQuestion())).toBe(true);
        expect(
            isMockQuestion(
                makeQuestion({
                    metadata: {
                        exam: 'gate',
                        set: 'CS',
                        paperType: 'Mock',
                        language: 'English',
                    },
                })
            )
        ).toBe(true);
    });

    it('rejects official papers', () => {
        expect(
            isMockQuestion(
                makeQuestion({
                    metadata: {
                        exam: 'gate',
                        set: '1',
                        paperType: 'Original',
                        language: 'English',
                    },
                })
            )
        ).toBe(false);
    });
});

describe('getQuestionSourceLabel', () => {
    it('labels mock questions as EXAM BRANCH MOCK YEAR', () => {
        expect(getQuestionSourceLabel(makeQuestion())).toBe(
            'GATE CS QUEST MOCK 2026'
        );
    });

    it('appends the paper set number when shift is present', () => {
        expect(
            getQuestionSourceLabel(
                makeQuestion({
                    metadata: {
                        exam: 'gate',
                        set: 'CS',
                        shift: 1,
                        paperType: 'official',
                        language: 'English',
                    },
                })
            )
        ).toBe('GATE CS SET 1 2026');
    });

    it('omits the set number when shift is missing', () => {
        expect(
            getQuestionSourceLabel(
                makeQuestion({
                    metadata: {
                        exam: 'gate',
                        set: 'CS',
                        paperType: 'official',
                        language: 'English',
                    },
                })
            )
        ).toBe('GATE CS 2026');
    });

    it('joins multi-exam metadata', () => {
        expect(
            getQuestionSourceLabel(
                makeQuestion({
                    year: 2025,
                    metadata: {
                        exam: ['gate', 'da'],
                        set: 'CS',
                        paperType: 'mock',
                        language: 'English',
                    },
                })
            )
        ).toBe('GATE / DA CS QUEST MOCK 2025');
    });

    it('omits an empty branch', () => {
        expect(
            getQuestionSourceLabel(
                makeQuestion({
                    metadata: {
                        exam: 'gate',
                        set: '',
                        paperType: 'mock',
                        language: 'English',
                    },
                })
            )
        ).toBe('GATE QUEST MOCK 2026');
    });

    it('falls back when the year is missing', () => {
        expect(
            getQuestionSourceLabel(
                makeQuestion({ year: undefined as unknown as number })
            )
        ).toBe('Year Unknown');
    });
});
