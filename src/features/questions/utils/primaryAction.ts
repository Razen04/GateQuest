export type PrimaryQuestionAction = 'check' | 'show-answer' | 'explanation';

/** Single action shown in the mobile bottom bar. */
export function getPrimaryQuestionAction({
    showAnswer,
    canSubmit,
    canShowAnswer,
    hasSelection,
}: {
    showAnswer: boolean;
    canSubmit: boolean;
    canShowAnswer: boolean;
    hasSelection: boolean;
}): PrimaryQuestionAction {
    if (showAnswer) return 'explanation';
    if (canSubmit && canShowAnswer) {
        return hasSelection ? 'check' : 'show-answer';
    }
    return 'explanation';
}
