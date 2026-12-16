import { describe, expect, it } from 'vitest';
import {
    formatClipRange,
    parseYouTubeSegment,
    parseYouTubeVideoId,
    youtubeEmbedUrl,
} from '../youtube';

describe('parseYouTubeVideoId', () => {
    it('accepts normal YouTube links', () => {
        expect(
            parseYouTubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        ).toBe('dQw4w9WgXcQ');
        expect(parseYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ')).toBe(
            'dQw4w9WgXcQ'
        );
    });

    it('accepts live stream links', () => {
        expect(
            parseYouTubeVideoId(
                'https://www.youtube.com/live/XtNpXnRyldk?t=4366&end=8153'
            )
        ).toBe('XtNpXnRyldk');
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

describe('YouTube clip segments', () => {
    it('parses t and end from a watch link', () => {
        expect(
            parseYouTubeSegment(
                'https://www.youtube.com/watch?v=IUAIytbb2mw&t=2181s&end=2400'
            )
        ).toEqual({ videoId: 'IUAIytbb2mw', start: 2181, end: 2400 });
    });

    it('parses HTML-escaped links stored from rich text', () => {
        expect(
            parseYouTubeSegment(
                'https://www.youtube.com/watch?v=IUAIytbb2mw&amp;t=2181s&amp;end=2848'
            )
        ).toEqual({ videoId: 'IUAIytbb2mw', start: 2181, end: 2848 });
    });

    it('parses clip times from a live link', () => {
        expect(
            parseYouTubeSegment(
                'https://www.youtube.com/live/XtNpXnRyldk?t=4366&end=8153'
            )
        ).toEqual({ videoId: 'XtNpXnRyldk', start: 4366, end: 8153 });
    });

    it('parses start and end in clock formats', () => {
        expect(
            parseYouTubeSegment(
                'https://youtu.be/IUAIytbb2mw?start=36m21s&end=40m'
            )
        ).toEqual({ videoId: 'IUAIytbb2mw', start: 2181, end: 2400 });
    });

    it('builds an embed URL with start and end', () => {
        expect(youtubeEmbedUrl('IUAIytbb2mw', { start: 2181, end: 2400 })).toBe(
            'https://www.youtube-nocookie.com/embed/IUAIytbb2mw?rel=0&start=2181&end=2400'
        );
    });

    it('formats the clip badge', () => {
        expect(
            formatClipRange({
                videoId: 'IUAIytbb2mw',
                start: 2181,
                end: 2400,
            })
        ).toBe('36:21 – 40:00');
    });
});
