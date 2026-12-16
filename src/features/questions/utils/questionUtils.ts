import type { NumericalQuestion, Question } from '@/shared/types/storage.js';

// Get difficulty class names
export const getDifficultyClassNames = (difficulty: string) => {
    if (!difficulty) return 'bg-gray-100 text-gray-700'; // Default for unknown

    const difficultyLower = difficulty.toLowerCase();

    if (difficultyLower === 'easy') return 'bg-green-100 text-green-700';
    if (difficultyLower === 'medium' || difficultyLower === 'normal')
        return 'bg-yellow-100 text-yellow-700';
    if (difficultyLower === 'hard') return 'bg-red-100 text-red-700';

    return 'bg-gray-100 text-gray-700'; // Default fallback
};

/**
 * Mock-series questions are tagged with `paperType: 'mock'` in their
 * metadata. That flag is what distinguishes them from regular PYQs in
 * the practice list and question header.
 */
export const isMockQuestion = (q: Question): boolean =>
    q.metadata?.paperType?.toLowerCase() === 'mock';

/**
 * Source badge text.
 *
 * Mocks read `EXAM BRANCH SET n QUEST MOCK YEAR` and regular PYQs read
 * `EXAM BRANCH SET n YEAR` (e.g. "GATE CS SET 1 2026"). `metadata.set` is the
 * branch and `metadata.shift` is the paper set number; either may be absent.
 */
export const getQuestionSourceLabel = (q: Question): string => {
    if (!q.year) return 'Year Unknown';

    const exams = Array.isArray(q.metadata?.exam)
        ? q.metadata.exam
        : [q.metadata?.exam || 'GATE'];
    const branch = q.metadata?.set?.trim();
    const shift = q.metadata?.shift;

    const parts = [exams.join(' / ').toUpperCase()];
    if (branch) parts.push(branch);
    if (shift !== undefined && shift !== null && `${shift}`.trim() !== '') {
        parts.push(`SET ${shift}`);
    }
    if (isMockQuestion(q)) parts.push('QUEST MOCK');
    parts.push(String(q.year));

    return parts.join(' ');
};

// Determine if current question is a multiple selection question
export const isMultipleSelection = (currentQuestion: Question) => {
    if (!currentQuestion) return false;

    const isTypeMatch = currentQuestion.question_type
        ?.toLowerCase()
        .includes('multiple-select');

    const isTagMatch =
        currentQuestion.tags &&
        Array.isArray(currentQuestion.tags) &&
        currentQuestion.tags.some((tag) => {
            const t = tag.toLowerCase();
            return (
                t.includes('multiple-select') ||
                t.includes('multiple select') ||
                t.includes('multiple-selects') ||
                t.includes('multiple selects')
            );
        });

    return isTypeMatch || isTagMatch;
};

/** Empty or invalid numeric input is "no answer", not NaN. */
export function parseNumericalInput(raw: string): number | null {
    const value = raw.trim();
    if (!value) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

export function isNumericalQuestion(q: Question): q is NumericalQuestion {
    return q.question_type.toLowerCase().includes('numerical');
}

export const getQuestionTypeText = (q: Question) => {
    const type = q.question_type?.toLowerCase().trim();
    if (!type) return 'Question';

    if (type.includes('numerical')) return 'Numerical Answer';
    if (type.includes('multiple-select') || isMultipleSelection(q))
        return 'Multiple Select Question';
    if (type.includes('multiple-choice')) return 'Multiple Choice Question';

    // Fallback: preserve original text as-is
    return q.question_type!;
};

// Get correct answer text
export const getCorrectAnswerText = (
    currentQuestion: Question
): number | number[] | string => {
    if (!currentQuestion) return '';

    try {
        if (isNumericalQuestion(currentQuestion)) {
            const spec = currentQuestion.correct_answer;
            switch (spec.type) {
                case 'exact':
                    return spec.value.toString();

                case 'multiple':
                    return spec.values.join(', ');

                case 'range':
                    return spec.inclusive !== false
                        ? `${spec.min} to ${spec.max} (inclusive)`
                        : `${spec.min} to ${spec.max} (exclusive)`;

                case 'tolerance':
                    return `${spec.value} ± ${spec.tolerance}`;
            }
        }

        if (
            isMultipleSelection(currentQuestion) &&
            Array.isArray(currentQuestion.correct_answer)
        ) {
            // For multiple selection, show all correct options
            const correctIndices = currentQuestion.correct_answer;
            if (Array.isArray(currentQuestion.options)) {
                const correctOptions = correctIndices
                    .map((index) => currentQuestion.options![index])
                    .filter(Boolean);
                return correctOptions.join(', ');
            }
        }

        if (
            Array.isArray(currentQuestion.correct_answer) &&
            currentQuestion.options &&
            Array.isArray(currentQuestion.options)
        ) {
            const index = currentQuestion.correct_answer[0];
            if (
                index !== undefined &&
                currentQuestion.options[index] !== undefined
            ) {
                return currentQuestion.options[index];
            }
        }

        return currentQuestion.correct_answer || 'Answer not available';
    } catch (error) {
        console.error('Error getting correct answer text:', error);
        return 'Answer not available';
    }
};

export const getQuestionDisplayText = (question: Question) => {
    if (!question?.question) return 'Question content unavailable';

    const maxLength = 120;
    if (question.question.length <= maxLength) {
        // Just return the raw string
        return question.question;
    }

    let truncated = question.question.substring(0, maxLength);

    // ... (the rest of the truncation logic remains the same)
    const openCount = (truncated.match(/\$/g) || []).length;
    if (openCount % 2 !== 0) {
        const lastDollarIndex = truncated.lastIndexOf('$');
        if (lastDollarIndex > 0) {
            truncated = truncated.substring(0, lastDollarIndex);
        }
    }

    // Return the final processed string
    return `${truncated}...`;
};
