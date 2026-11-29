/**
 * Peer statistics are withheld until there is a usable sample. With one
 * or two attempts a percentage reads as fact ("100% correct") when it is
 * just noise. Mirrors the >10 gate used by `dynamic_difficulty_stats`.
 */
export const MIN_PEER_ATTEMPTS = 10;

export const hasEnoughPeerData = (
    totalAttempts: number | null | undefined
): boolean => (totalAttempts ?? 0) >= MIN_PEER_ATTEMPTS;

type OptionPercentagesParams = {
    distribution: Record<string, number> | null | undefined;
    totalAttempts: number;
    optionCount: number;
    multipleSelection: boolean;
};

/**
 * Percentages shown next to each option in peer stats.
 *
 * MCQ: one selection per person, so the denominator is the number of
 * recorded selections (not `total_attempts`, which can include reveals
 * without a selection). Largest-remainder rounding keeps the displayed
 * values at exactly 100% instead of drifting to 99%/101%.
 *
 * MSQ: one person can select several options, so the denominator stays the
 * number of people who attempted and the values may sum above 100%.
 */
export const calculateOptionPercentages = ({
    distribution,
    totalAttempts,
    optionCount,
    multipleSelection,
}: OptionPercentagesParams): number[] | null => {
    if (!distribution || optionCount <= 0) return null;

    const counts = Array.from({ length: optionCount }, (_, index) => {
        const count = distribution[String(index)];
        return typeof count === 'number' && Number.isFinite(count) && count > 0
            ? count
            : 0;
    });

    if (multipleSelection) {
        if (totalAttempts <= 0) return null;
        return counts.map((count) => Math.round((count / totalAttempts) * 100));
    }

    const totalSelections = counts.reduce((sum, count) => sum + count, 0);
    if (totalSelections <= 0) return null;

    const exact = counts.map((count) => (count / totalSelections) * 100);
    const percentages = exact.map((value) => Math.floor(value));
    let remainder = Math.round(
        100 - percentages.reduce((sum, value) => sum + value, 0)
    );

    const byFraction = exact
        .map((value, index) => ({
            index,
            fraction: value - (percentages[index] ?? 0),
        }))
        .sort((a, b) => b.fraction - a.fraction || a.index - b.index);

    for (const { index } of byFraction) {
        if (remainder <= 0) break;
        percentages[index] = (percentages[index] ?? 0) + 1;
        remainder -= 1;
    }

    return percentages;
};
