import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Question } from '@/shared/types/storage';
import useQuestions from '../useQuestions';

const RESYNC_KEY = 'gatequest-branch-scope-resync-v2';

const mocks = vi.hoisted(() => ({
    rpc: vi.fn(),
    getQuestionsBySubject: vi.fn(),
    getSubjectSyncMetadata: vi.fn(),
    bulkUpsertQuestions: vi.fn(),
    clearSubjectSyncMetadata: vi.fn(),
    clearAllSubjectSyncMetadata: vi.fn(),
    updateSubjectSyncMetadata: vi.fn(),
    toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('sonner', () => ({ toast: mocks.toast }));

vi.mock('@/shared/utils/supabaseClient', () => ({
    supabase: { rpc: mocks.rpc },
}));

vi.mock('@/storage/questionRepository', () => ({
    getQuestionsBySubject: mocks.getQuestionsBySubject,
    getSubjectSyncMetadata: mocks.getSubjectSyncMetadata,
    bulkUpsertQuestions: mocks.bulkUpsertQuestions,
    clearSubjectSyncMetadata: mocks.clearSubjectSyncMetadata,
    clearAllSubjectSyncMetadata: mocks.clearAllSubjectSyncMetadata,
    updateSubjectSyncMetadata: mocks.updateSubjectSyncMetadata,
}));

vi.mock('@/app/stores/useGoalStore', () => ({
    useGoalStore: (selector: (state: unknown) => unknown) =>
        selector({
            userGoal: { branch_id: 'cs', target_exams: ['gate'] },
            subjects: [{ id: 'subject-1', slug: 'aptitude' }],
        }),
}));

vi.mock('@/app/stores/useSettingsStore', () => ({
    useSettingsStore: (selector: (state: unknown) => unknown) =>
        selector({ settings: { allBranchQuestions: false } }),
}));

vi.mock('@/shared/hooks/useGoal', () => ({
    default: () => ({ getPracticeSubjects: vi.fn() }),
}));

const remoteQuestion = {
    id: '11111111-1111-4111-8111-111111111111',
    subject_id: 'subject-1',
    updated_at: '2026-01-01T00:00:00.000Z',
    metadata: { exam: ['GATE'], set: 'CS' },
} as unknown as Question;

describe('useQuestions branch-scope resync', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.clearAllMocks();
        mocks.getQuestionsBySubject.mockResolvedValue([]);
        mocks.getSubjectSyncMetadata.mockResolvedValue(undefined);
    });

    it('keeps the one-time resync pending when the fetch fails', async () => {
        mocks.rpc.mockResolvedValue({
            data: null,
            error: { message: 'network down' },
        });

        const { result } = renderHook(() => useQuestions('subject-1'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));

        expect(result.current.error).toContain('network down');
        expect(localStorage.getItem(RESYNC_KEY)).toBeNull();
        expect(mocks.updateSubjectSyncMetadata).not.toHaveBeenCalled();
    });

    it('marks the resync complete after a successful fetch', async () => {
        mocks.rpc.mockResolvedValue({ data: [remoteQuestion], error: null });
        mocks.getQuestionsBySubject
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([remoteQuestion]);

        const { result } = renderHook(() => useQuestions('subject-1'));

        await waitFor(() => expect(localStorage.getItem(RESYNC_KEY)).toBe('1'));

        expect(result.current.error).toBe('');
        expect(mocks.bulkUpsertQuestions).toHaveBeenCalledWith([
            remoteQuestion,
        ]);
        expect(result.current.questions).toHaveLength(1);
    });
});
