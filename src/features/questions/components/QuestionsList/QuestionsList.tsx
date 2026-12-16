import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useMemo, useState } from 'react';
import { useGoalStore } from '@/app/stores/useGoalStore';
import { useSettingsStore } from '@/app/stores/useSettingsStore';
import useFilters from '@/features/questions/hooks/useFilters';
import usePagination from '@/features/questions/hooks/usePagination';
import useUrlFilters from '@/features/questions/hooks/useUrlFilters';
import { isSharedSubject } from '@/features/questions/utils/branchScope';
import { notMeaningfulTags } from '@/shared/data/notMeaningfulTags';
import type { Question, RevisionQuestion } from '@/shared/types/storage';
import { normalizeTag } from '@/shared/utils/helper';
import Header from './Header';
import List from './List';
import SearchAndFilters from './SearchAndFilters';

type OnQuestionClick =
    | ((id: string, filteredList: Question[]) => void)
    | ((id: string, filteredList: RevisionQuestion[]) => void);

type FilterMode = 'practice' | 'revision';

interface QuestionsListProps {
    questions: RevisionQuestion[];
    title?: string;
    onQuestionClick?: OnQuestionClick;
    onBack: () => void;
    subject?: string | undefined;
    mode: FilterMode;
}

const QuestionsList: React.FC<QuestionsListProps> = ({
    questions,
    title = 'Questions',
    onQuestionClick,
    onBack,
    subject,
    mode,
}) => {
    const [selectedQuestion, setSelectedQuestion] = useState<string | null>(
        null
    );
    const [showFilters, setShowFilters] = useState(false);

    const userGoal = useGoalStore((s) => s.userGoal);
    const allBranchQuestions = useSettingsStore(
        (s) => s.settings.allBranchQuestions
    );
    const availableExam = (userGoal?.target_exams as string[]) || [];

    const isBranchScopedSubject = isSharedSubject(subject);

    const {
        loading,
        filteredQuestions,
        searchQuery,
        setSearchQuery,
        difficultyFilter,
        setDifficultyFilter,
        yearFilter,
        setYearFilter,
        topicFilter,
        setTopicFilter,
        attemptFilter,
        setAttemptFilter,
        examFilter,
        setExamFilter,
        tagFilter,
        setTagFilter,
        branchFilter,
        setBranchFilter,
    } = useFilters(questions, subject ?? null, selectedQuestion, mode);

    // Drop any stale branch selection that became hidden by the toggle.
    useEffect(() => {
        if (
            !isBranchScopedSubject ||
            allBranchQuestions ||
            branchFilter.length === 0
        )
            return;
        const allowed = (userGoal?.branch_id ?? '').toUpperCase();
        if (branchFilter.some((b) => b.toUpperCase() !== allowed)) {
            setBranchFilter([]);
        }
    }, [
        isBranchScopedSubject,
        allBranchQuestions,
        branchFilter,
        userGoal?.branch_id,
        setBranchFilter,
    ]);

    useUrlFilters({
        searchQuery,
        setSearchQuery,
        difficultyFilter,
        setDifficultyFilter,
        yearFilter,
        setYearFilter,
        topicFilter,
        setTopicFilter,
        attemptFilter,
        setAttemptFilter,
        examFilter,
        setExamFilter,
        tagFilter,
        setTagFilter,
        branchFilter,
        setBranchFilter,
    });

    const { currentPage, setCurrentPage, totalPages, pageItems, listRef } =
        usePagination(filteredQuestions, 20);

    const handleQuestionClick = (id: string) => {
        setSelectedQuestion(id);

        if (onQuestionClick) {
            onQuestionClick(id, filteredQuestions);
        }
    };

    const years = useMemo(() => {
        const allYears = questions
            .map((q) => String(q.year))
            .filter((y) => !Number.isNaN(Number(y)));

        return [...new Set(allYears)].sort((a, b) => Number(b) - Number(a));
    }, [questions]);

    const topics = useMemo(() => {
        const allTopics = questions
            .map((q) => q.topic || '')
            .filter((t) => t.trim() !== '');

        return [...new Set(allTopics)];
    }, [questions]);

    const tags = useMemo(() => {
        const allTags = questions.flatMap((q) => q.tags ?? []);

        const uniqueCleanTags = new Set<string>();

        allTags.forEach((tag) => {
            const clean = normalizeTag(tag);

            if (clean && !notMeaningfulTags.includes(clean)) {
                uniqueCleanTags.add(clean);
            }
        });

        return Array.from(uniqueCleanTags).sort();
    }, [questions]);

    const branches = useMemo(() => {
        if (isBranchScopedSubject && !allBranchQuestions) {
            // With branch-scoped questions on, only the user's own branch
            // should be selectable in the filter.
            const branch = (userGoal?.branch_id ?? '').toUpperCase();
            return branch ? [branch] : [];
        }

        const allBranches = questions.flatMap((q) => {
            const branch = q.metadata?.set;

            if (!branch) return [];

            return Array.isArray(branch) ? branch : [branch];
        });

        return [...new Set(allBranches)].sort();
    }, [
        questions,
        isBranchScopedSubject,
        allBranchQuestions,
        userGoal?.branch_id,
    ]);

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key="questions-list"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="p-6 dark:text-white max-w-4xl mx-auto"
            >
                <Header
                    questions={filteredQuestions}
                    attemptFilter={attemptFilter}
                    handleBack={onBack}
                />

                <SearchAndFilters
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    showFilters={showFilters}
                    setShowFilters={() => setShowFilters((prev) => !prev)}
                    difficultyFilter={difficultyFilter}
                    setDifficultyFilter={setDifficultyFilter}
                    yearFilter={yearFilter}
                    setYearFilter={setYearFilter}
                    topicFilter={topicFilter}
                    setTopicFilter={setTopicFilter}
                    attemptFilter={attemptFilter}
                    setAttemptFilter={setAttemptFilter}
                    years={years}
                    topics={topics}
                    examFilter={examFilter}
                    setExamFilter={setExamFilter}
                    tags={tags}
                    tagFilter={tagFilter}
                    setTagFilter={setTagFilter}
                    availableExams={availableExam}
                    branchFilter={branchFilter}
                    setBranchFilter={setBranchFilter}
                    branches={branches}
                    showBranchFilter={isBranchScopedSubject}
                />

                <div>
                    <div className="overflow-hidden">
                        <div className="mb-2">
                            <h2 className="font-semibold text-blue-500 text-xl">
                                {title}
                            </h2>
                        </div>

                        {filteredQuestions.length > 0 ? (
                            <List
                                loading={loading}
                                listRef={listRef}
                                questions={pageItems}
                                handleQuestionClick={handleQuestionClick}
                                currentPage={currentPage}
                                totalPages={totalPages}
                                setCurrentPage={setCurrentPage}
                            />
                        ) : (
                            <div className="p-4 sm:p-8 text-center text-xs sm:text-base">
                                No questions match your criteria.
                            </div>
                        )}
                    </div>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default QuestionsList;
