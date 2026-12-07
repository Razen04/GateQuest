/** Minimum horizontal travel (px) that counts as a swipe. */
const SWIPE_THRESHOLD = 50;

/**
 * Resolve a horizontal touch swipe into the next hero slide.
 * Vertical scrolls and short drags are ignored.
 */
export function slideAfterSwipe(
    current: number,
    deltaX: number,
    deltaY: number,
    slideCount: number
): number | null {
    if (slideCount < 2) return null;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD) return null;
    if (Math.abs(deltaX) < Math.abs(deltaY) * 1.5) return null;

    const step = deltaX < 0 ? 1 : -1;
    return (current + step + slideCount) % slideCount;
}
