import { describe, expect, it } from 'vitest';
import { containsProfanity, maskProfanity } from '../discussionFilter';

describe('discussionFilter', () => {
    it('detects profanity before a comment is submitted', () => {
        expect(containsProfanity('what the fuck')).toBe(true);
        expect(containsProfanity('hello #34')).toBe(false);
    });

    it('masks profanity when rendering a comment', () => {
        expect(maskProfanity('what the fuck')).toBe('what the ****');
    });

    it('leaves clean text and shortcuts untouched', () => {
        expect(maskProfanity('See #34 and @razen')).toBe('See #34 and @razen');
    });
});
