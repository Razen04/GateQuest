import { describe, expect, it } from 'vitest';
import { slideAfterSwipe } from '../heroSlides';

describe('slideAfterSwipe', () => {
    it('advances on a left swipe and wraps around', () => {
        expect(slideAfterSwipe(0, -80, 5, 3)).toBe(1);
        expect(slideAfterSwipe(2, -80, 5, 3)).toBe(0);
    });

    it('goes back on a right swipe', () => {
        expect(slideAfterSwipe(1, 80, 5, 3)).toBe(0);
        expect(slideAfterSwipe(0, 80, 5, 3)).toBe(2);
    });

    it('ignores short or vertical movements', () => {
        expect(slideAfterSwipe(0, -30, 2, 3)).toBeNull();
        expect(slideAfterSwipe(0, -60, 80, 3)).toBeNull();
        expect(slideAfterSwipe(0, -80, 5, 1)).toBeNull();
    });
});
