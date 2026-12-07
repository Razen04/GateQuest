import { describe, expect, it } from 'vitest';
import { parseYouTubeVideoId, youtubeEmbedUrl } from '../youtube';

describe('parseYouTubeVideoId', () => {
    it('accepts normal YouTube links', () => {
        expect(
            parseYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        ).toBe('dQw4w9WgXcQ');
        expect(parseYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe(
            'dQw4w9WgXcQ'
        );
    });

    it('accepts embed and shorts links', () => {
        expect(
            parseYouTubeVideoId(
                'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
            )
        ).toBe('dQw4w9WgXcQ');
        expect(
            parseYouTubeVideoId('https://youtube.com/shorts/dQw4w9WgXcQ')
        ).toBe('dQw4w9WgXcQ');
    });

    it('rejects invalid or non-YouTube links', () => {
        expect(parseYouTubeVideoId(null)).toBeNull();
        expect(parseYouTubeVideoId('')).toBeNull();
        expect(parseYouTubeVideoId('not a url')).toBeNull();
        expect(
            parseYouTubeVideoId('https://example.com/watch?v=dQw4w9WgXcQ')
        ).toBeNull();
        expect(parseYouTubeVideoId('https://youtu.be/short')).toBeNull();
    });

    it('builds a privacy-enhanced embed URL', () => {
        expect(youtubeEmbedUrl('dQw4w9WgXcQ')).toBe(
            'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0'
        );
    });
});
