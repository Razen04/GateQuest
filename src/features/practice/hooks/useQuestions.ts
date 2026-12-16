// This custom hook is responsible for fetching questions for a given subject.
// It handles loading and error states, and implements a caching strategy using localStorage to reduce network requests.
// It also compresses data to save space in localStorage and handles migration for existing uncompressed data.

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useGoalStore } from '@/app/stores/useGoalStore';
import { useSettingsStore } from '@/app/stores/useSettingsStore';
import {
    isQuestionInScope,
    isSharedSubject,
} from '@/features/questions/utils/branchScope';
import useGoal from '@/shared/hooks/useGoal';
import type { Question } from '@/shared/types/storage';
import { sortQuestionsByYear } from '@/shared/utils/helper';
import { supabase } from '@/shared/utils/supabaseClient';
import {
    bulkUpsertQuestions,
    clearAllSubjectSyncMetadata,
    clearSubjectSyncMetadata,
    getQuestionsBySubject,
    getSubjectSyncMetadata,
    updateSubjectSyncMetadata,
} from '@/storage/questionRepository';

// We normalise the mixed "exam" metadata (string or string[])
const isQuestionInActiveExams = (q: Question, activeExams: string[]) => {
    const examData = q.metadata?.exam;
    if (!examData) return false;

    const normalizedActive = activeExams.map((e) => e.toUpperCase());

    // if the metadata is an array
    if (Array.isArray(examData)) {
        return examData.some((e) => normalizedActive.includes(e.toUpperCase()));
    }

    return normalizedActive.includes(examData.toUpperCase());
};

const getLatestTimestamp = (
    questions: Question[],
    currentMax: string | undefined
) => {
    if (!questions.length) return currentMax;

    let max = currentMax || '';
    questions.forEach((q) => {
        if (q.updated_at && q.updated_at > max) {
            max = q.updated_at;
        }
    });
    return max;
};

// Bump this when the cache needs rebuilding after a scope/filter fix.
const BRANCH_SCOPE_RESYNC_KEY = 'gatequest-branch-scope-resync-v2';

// Questions fetch using supabase, routed through the RPC so mock
// questions are gated by tier + session server-side. RLS alone would
// allow any participant; the RPC is stricter (tier-1+ AND completed
// session via user_can_access_mock()).
const fetchQuestionsBySubject = async (
    subject_id: string | undefined,
    last_fetched_at: string | undefined,
    _examId: string | undefined
) => {
    if (!subject_id) return [];

    const { data, error } = await supabase.rpc('fetch_practice_questions', {
        p_subject_id: subject_id,
        p_last_fetched_at: last_fetched_at ?? null,
    });

    if (error) {
        // Surface the failure so the caller does not mark the sync (or the
        // one-time resync) as completed.
        throw new Error(`Error fetching questions: ${error.message}`);
    }

    return (data || []) as Question[];
};

// Fetches questions for a specific subject.
const useQuestions = (subjectId: string | undefined) => {
    const [allQuestions, setAllQuestions] = useState<Question[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    const userGoal = useGoalStore((s) => s.userGoal);
    const subjects = useGoalStore((s) => s.subjects);
    const allBranchQuestions = useSettingsStore(
        (s) => s.settings.allBranchQuestions
    );
    const { getPracticeSubjects } = useGoal();

    // we will filter questions in-memory for display
    const filteredQuestions = useMemo(() => {
        const activeExams = (userGoal?.target_exams as string[]) || [];
        const branchId = userGoal?.branch_id ?? '';
        const subject = subjects.find((item) => item.id === subjectId);
        const isBranchScopedSubject = isSharedSubject(subject?.slug);

        return allQuestions.filter(
            (q) =>
                isQuestionInActiveExams(q, activeExams) &&
                isQuestionInScope(
                    q,
                    branchId,
                    allBranchQuestions,
                    isBranchScopedSubject
                )
        );
    }, [
        allQuestions,
        userGoal?.target_exams,
        userGoal?.branch_id,
        allBranchQuestions,
        subjects,
        subjectId,
        getPracticeSubjects,
        subjectId,
    ]);

    // When the branch scope changes, force a full sync: the delta timestamp
    // would otherwise skip questions that were excluded on the previous sync.
    const previousScope = useRef(allBranchQuestions);
    useEffect(() => {
        if (previousScope.current !== allBranchQuestions) {
            previousScope.current = allBranchQuestions;
            if (subjectId) void clearSubjectSyncMetadata(subjectId);
        }
    }, [allBranchQuestions, subjectId]);

    useEffect(() => {
        // A guard to prevent fetching if the subject is not yet defined.
        if (!subjectId) {
            setIsLoading(false);
            return;
        }

        let isMounted = true;
        const fetchData = async () => {
            setIsLoading(true);
            setError('');
            try {
                let localData: Question[] = [];
                localData = await getQuestionsBySubject(subjectId);

                if (isMounted) {
                    setAllQuestions(sortQuestionsByYear(localData));
                    if (localData.length > 0) setIsLoading(false);
                }

                // Background Sync
                const syncMeta = await getSubjectSyncMetadata(subjectId);
                // One-time full resync: older caches were filled while the
                // branch filter incorrectly scoped shared subjects.
                const needsScopeResync = (() => {
                    try {
                        return !localStorage.getItem(BRANCH_SCOPE_RESYNC_KEY);
                    } catch {
                        return false;
                    }
                })();
                const lastFetched = needsScopeResync
                    ? undefined
                    : syncMeta?.last_fetched_at;
                const lastSynced = needsScopeResync
                    ? undefined
                    : syncMeta?.last_sync;

                if (needsScopeResync) {
                    await clearAllSubjectSyncMetadata();
                }

                let remoteUpdates: Question[] = [];
                let remotedFetched = false;
                if (
                    !lastSynced ||
                    Date.now() - Number(lastSynced) >= 1 * 60 * 60 * 1000
                ) {
                    remoteUpdates = await fetchQuestionsBySubject(
                        subjectId,
                        lastFetched,
                        undefined
                    ); // we will sync everything
                    await updateSubjectSyncMetadata(subjectId);
                    remotedFetched = true;
                    // Only mark the one-time resync as done once the fetch
                    // succeeded; a failed request is retried on the next load.
                    if (needsScopeResync) {
                        try {
                            localStorage.setItem(BRANCH_SCOPE_RESYNC_KEY, '1');
                        } catch {
                            // Storage may be unavailable; retry next load.
                        }
                    }
                }

                if (remoteUpdates.length > 0) {
                    await bulkUpsertQuestions(remoteUpdates);
                    const newMaxTime = getLatestTimestamp(
                        remoteUpdates,
                        lastFetched
                    );
                    if (newMaxTime) {
                        await updateSubjectSyncMetadata(subjectId, newMaxTime);
                    }

                    // refresh UI
                    const updatedLocal = await getQuestionsBySubject(subjectId);
                    if (isMounted)
                        setAllQuestions(sortQuestionsByYear(updatedLocal));

                    if (isMounted && remotedFetched)
                        toast.success('Questions updated.');
                }
            } catch (err) {
                if (err instanceof Error) {
                    setError(err.message);
                } else {
                    console.error(String(err)); // fallback for non-Error objects
                }
                toast.error(
                    'Could not load questions. Try clearing cache and fetch again.'
                );
            } finally {
                // Ensure the loading state is set to false in all cases (success or error).
                if (isMounted) setIsLoading(false);
            }
        };

        fetchData();

        return () => {
            isMounted = false;
        };
    }, [subjectId, allBranchQuestions]); // Re-sync when the branch scope changes

    // Expose the questions, loading state, and error state to the component.
    return { questions: filteredQuestions, isLoading, error };
};

export default useQuestions;
