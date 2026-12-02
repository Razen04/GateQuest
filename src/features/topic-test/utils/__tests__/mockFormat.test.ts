import { describe, expect, it } from 'vitest';
import { effectiveAttemptSeconds, formatCountdown } from '../mockFormat';

describe('formatCountdown', () => {
    it('shows days for mocks more than a week away', () => {
        expect(formatCountdown(7 * 86400)).toBe('7d');
        expect(formatCountdown(2 * 86400 + 3 * 3600)).toBe('2d 3h');
    });

    it('keeps the existing short format for near-term countdowns', () => {
        expect(formatCountdown(3600)).toBe('1h');
        expect(formatCountdown(65)).toBe('1m 5s');
        expect(formatCountdown(8)).toBe('8s');
        expect(formatCountdown(null)).toBe('');
    });
});

describe('effectiveAttemptSeconds', () => {
    const start = '2026-12-02T03:33:12Z';
    const end = '2026-12-02T03:35:00Z';

    it('uses wall clock when the timers agree within 25%', () => {
        expect(
            effectiveAttemptSeconds(start, '2026-12-02T03:34:52Z', 110, 5400)
        ).toBe(100);
    });

    it('falls back to capped per-question timers on a huge gap', () => {
        expect(effectiveAttemptSeconds(start, end, 5083, 5400)).toBe(5083);
        expect(effectiveAttemptSeconds(start, end, 6000, 5400)).toBe(5400);
    });

    it('handles missing timestamps or timers', () => {
        expect(effectiveAttemptSeconds(null, null, 50, 5400)).toBe(50);
        expect(effectiveAttemptSeconds(start, end, 0, 5400)).toBe(108);
    });
});
