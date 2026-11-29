import { describe, expect, it } from 'vitest';
import { formatCountdown } from '../mockFormat';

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
