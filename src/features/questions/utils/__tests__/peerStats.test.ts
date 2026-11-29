import { describe, expect, it } from 'vitest';
import {
    calculateOptionPercentages,
    hasEnoughPeerData,
    MIN_PEER_ATTEMPTS,
} from '../peerStats';

describe('hasEnoughPeerData', () => {
    it('withholds stats below the minimum sample', () => {
        expect(MIN_PEER_ATTEMPTS).toBe(10);
        expect(hasEnoughPeerData(0)).toBe(false);
        expect(hasEnoughPeerData(9)).toBe(false);
        expect(hasEnoughPeerData(null)).toBe(false);
        expect(hasEnoughPeerData(undefined)).toBe(false);
    });

    it('shows stats once the minimum is reached', () => {
        expect(hasEnoughPeerData(10)).toBe(true);
        expect(hasEnoughPeerData(25)).toBe(true);
    });
});

describe('calculateOptionPercentages', () => {
    it('makes MCQ percentages add up to exactly 100', () => {
        const percentages = calculateOptionPercentages({
            distribution: { '0': 1, '1': 1, '2': 1, '3': 3 },
            totalAttempts: 6,
            optionCount: 4,
            multipleSelection: false,
        });

        expect(percentages).toEqual([17, 17, 16, 50]);
        expect(percentages?.reduce((sum, value) => sum + value, 0)).toBe(100);
    });

    it('ignores an inflated total for MCQ so stale stats still add up', () => {
        const percentages = calculateOptionPercentages({
            distribution: { '0': 2, '1': 1 },
            totalAttempts: 100,
            optionCount: 4,
            multipleSelection: false,
        });

        expect(percentages).toEqual([67, 33, 0, 0]);
    });

    it('keeps MSQ as a share of people who attempted, even above 100 total', () => {
        const percentages = calculateOptionPercentages({
            distribution: { '0': 1, '1': 1, '2': 1, '3': 1 },
            totalAttempts: 2,
            optionCount: 4,
            multipleSelection: true,
        });

        expect(percentages).toEqual([50, 50, 50, 50]);
    });

    it('returns null without a distribution or any selections', () => {
        expect(
            calculateOptionPercentages({
                distribution: null,
                totalAttempts: 10,
                optionCount: 4,
                multipleSelection: false,
            })
        ).toBeNull();
        expect(
            calculateOptionPercentages({
                distribution: {},
                totalAttempts: 10,
                optionCount: 4,
                multipleSelection: false,
            })
        ).toBeNull();
    });
});
