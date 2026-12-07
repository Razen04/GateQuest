import { describe, expect, it } from 'vitest';
import { normalizeSocialUrl } from '../socialLinks';

describe('normalizeSocialUrl', () => {
    it('keeps full URLs unchanged', () => {
        expect(normalizeSocialUrl('https://github.com/Razen04')).toBe(
            'https://github.com/Razen04'
        );
        expect(normalizeSocialUrl('http://example.com')).toBe(
            'http://example.com'
        );
    });

    it('adds https:// to bare domains', () => {
        expect(normalizeSocialUrl('github.com/Razen04')).toBe(
            'https://github.com/Razen04'
        );
        expect(normalizeSocialUrl(' www.youtube.com/@x ')).toBe(
            'https://www.youtube.com/@x'
        );
        expect(normalizeSocialUrl('//example.com')).toBe('https://example.com');
    });

    it('rejects empty or unsafe values', () => {
        expect(normalizeSocialUrl(null)).toBeNull();
        expect(normalizeSocialUrl('')).toBeNull();
        expect(normalizeSocialUrl('javascript:alert(1)')).toBeNull();
    });
});
