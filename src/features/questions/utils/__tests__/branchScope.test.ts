import { describe, expect, it } from 'vitest';
import type { Question } from '@/shared/types/storage';
import {
    isQuestionInScope,
    isSharedSubject,
    questionBranches,
} from '../branchScope';

const question = (set: string | string[] | undefined): Question =>
    ({ metadata: set === undefined ? {} : { set } }) as Question;

describe('isSharedSubject', () => {
    it('recognises only the branch-split subjects', () => {
        expect(isSharedSubject('aptitude')).toBe(true);
        expect(isSharedSubject('ENG-MATHS')).toBe(true);
        expect(isSharedSubject(' aptitude ')).toBe(true);
        expect(isSharedSubject('data-structures')).toBe(false);
        expect(isSharedSubject(null)).toBe(false);
        expect(isSharedSubject(undefined)).toBe(false);
    });
});

describe('questionBranches', () => {
    it('handles string, array and missing set values', () => {
        expect(questionBranches(question('CS'))).toEqual(['CS']);
        expect(questionBranches(question(['CS', 'DA']))).toEqual(['CS', 'DA']);
        expect(questionBranches(question(undefined))).toEqual([]);
    });
});

describe('isQuestionInScope', () => {
    const cs = question('CS');
    const da = question('DA');
    const shared = question(undefined);

    it('shows only own-branch universal questions when the toggle is off', () => {
        expect(isQuestionInScope(cs, 'cs', false, true)).toBe(true);
        expect(isQuestionInScope(da, 'cs', false, true)).toBe(false);
        // Strict rule: universal questions without an own-branch tag are hidden.
        expect(isQuestionInScope(shared, 'cs', false, true)).toBe(false);
    });

    it('never restricts core subjects', () => {
        expect(isQuestionInScope(cs, 'cs', false, false)).toBe(true);
        expect(isQuestionInScope(da, 'cs', false, false)).toBe(true);
        expect(isQuestionInScope(shared, 'cs', false, false)).toBe(true);
    });

    it('shows everything when the toggle is on', () => {
        expect(isQuestionInScope(da, 'cs', true, true)).toBe(true);
        expect(isQuestionInScope(shared, 'cs', true, true)).toBe(true);
    });
});
