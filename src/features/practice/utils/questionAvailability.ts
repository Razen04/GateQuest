export function isRequestedQuestionMissing(
    qid: string | undefined,
    questions: Array<{ id: string }>,
    loading: boolean
): boolean {
    if (!qid || loading) return false;
    return !questions.some((question) => String(question.id) === String(qid));
}
