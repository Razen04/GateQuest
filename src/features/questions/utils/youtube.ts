const VIDEO_ID = /^[a-zA-Z0-9_-]{11}$/;

export type YouTubeSegment = {
    videoId: string;
    start: number | null;
    end: number | null;
};

function parseYouTubeUrl(input: string | null | undefined): URL | null {
    if (!input) return null;
    // Stored links often come from HTML/rich text and contain `&amp;`.
    // Normalize those before parsing so `t`/`end` aren't lost.
    const value = input.trim().replace(/&amp;|&#38;|&#x26;/gi, '&');
    if (!value) return null;
    try {
        return new URL(value.startsWith('http') ? value : `https://${value}`);
    } catch {
        return null;
    }
}

function videoIdFromUrl(url: URL): string | null {
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
        return url.pathname.slice(1).split('/')[0] ?? null;
    }
    if (
        host === 'youtube.com' ||
        host === 'm.youtube.com' ||
        host === 'youtube-nocookie.com'
    ) {
        if (url.pathname === '/watch') return url.searchParams.get('v');
        if (url.pathname.startsWith('/embed/')) {
            return url.pathname.split('/')[2] ?? null;
        }
        if (url.pathname.startsWith('/shorts/')) {
            return url.pathname.split('/')[2] ?? null;
        }
        if (url.pathname.startsWith('/live/')) {
            return url.pathname.split('/')[2] ?? null;
        }
    }
    return null;
}

/** Accepts `2181`, `2181s`, `36m21s` or `1h2m3s`. */
function parseTime(value: string | null): number | null {
    if (!value) return null;
    const trimmed = value.trim();
    if (/^\d+$/.test(trimmed)) return Number(trimmed);

    const parts = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/i.exec(trimmed);
    if (!parts || (!parts[1] && !parts[2] && !parts[3])) return null;

    return (
        (Number(parts[1] ?? 0) || 0) * 3600 +
        (Number(parts[2] ?? 0) || 0) * 60 +
        (Number(parts[3] ?? 0) || 0)
    );
}

/**
 * Extract a YouTube video ID from a normal watch/youtu.be link.
 * Embed-format URLs are accepted too so old data keeps working.
 */
export function parseYouTubeVideoId(
    input: string | null | undefined
): string | null {
    const url = parseYouTubeUrl(input);
    if (!url) return null;
    const id = videoIdFromUrl(url);
    return id && VIDEO_ID.test(id) ? id : null;
}

/** Video ID plus optional clip times from `t`/`start` and `end`. */
export function parseYouTubeSegment(
    input: string | null | undefined
): YouTubeSegment | null {
    const videoId = parseYouTubeVideoId(input);
    const url = parseYouTubeUrl(input);
    if (!videoId || !url) return null;

    return {
        videoId,
        start: parseTime(
            url.searchParams.get('start') ?? url.searchParams.get('t')
        ),
        end: parseTime(url.searchParams.get('end')),
    };
}

export function youtubeEmbedUrl(
    videoId: string,
    segment?: Pick<YouTubeSegment, 'start' | 'end'> | null
): string {
    const params = new URLSearchParams();
    params.set('rel', '0');
    if (segment?.start != null && segment.start > 0) {
        params.set('start', String(segment.start));
    }
    if (segment?.end != null && segment.end > 0) {
        params.set('end', String(segment.end));
    }
    return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

const clock = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    const pad = (value: number) => String(value).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
};

/** Small label for clipped videos, e.g. `36:21 – 40:00`. */
export function formatClipRange(segment: YouTubeSegment | null): string | null {
    if (!segment || (segment.start == null && segment.end == null)) return null;
    const start = segment.start != null ? clock(segment.start) : 'start';
    const end = segment.end != null ? clock(segment.end) : 'end';
    return `${start} – ${end}`;
}
