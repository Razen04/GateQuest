import type { Question } from '@/shared/types/storage';

/** Subjects whose questions are split across branches. */
export const SHARED_SUBJECT_SLUGS = ['aptitude', 'eng-maths'];

/**
 * Engineering Mathematics is deliberately not flagged `is_universal` so XL
 * students do not receive it, so the slugs are the source of truth instead.
 */
export function isSharedSubject(slug: string | null | undefined): boolean {
    const normalized = slug?.trim().toLowerCase();
    return normalized ? SHARED_SUBJECT_SLUGS.includes(normalized) : false;
}

export function questionBranches(q: Question): string[] {
    const set = q.metadata?.set;
    if (set == null || set === '') return [];
    const values = Array.isArray(set) ? set : [set];
    return values.filter((v): v is string => typeof v === 'string');
}

/** True when a question belongs to the given branch (case-insensitive). */
export function isQuestionInBranch(q: Question, branchId: string): boolean {
    const branch = branchId.trim().toUpperCase();
    if (!branch) return false;
    return questionBranches(q).some(
        (value) => value.trim().toUpperCase() === branch
    );
}

/**
 * Client mirror of `question_in_branch_scope` for the local Dexie cache.
 * When allBranchQuestions is false, only own-branch questions are visible;
 * shared subjects with no own-branch tag are therefore hidden too.
 */
export function isQuestionInScope(
    q: Question,
    branchId: string,
    allBranchQuestions: boolean,
    isBranchScopedSubject = false
): boolean {
    // Core subjects are already branch-specific; only shared subjects
    // carry mixed-branch questions.
    if (!isBranchScopedSubject) return true;
    if (allBranchQuestions) return true;
    return isQuestionInBranch(q, branchId);
}
