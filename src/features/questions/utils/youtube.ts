const VIDEO_ID = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extract a YouTube video ID from a normal watch/youtu.be link.
 * Embed-format URLs are accepted too so old data keeps working.
 */
export function parseYouTubeVideoId(
    input: string | null | undefined
): string | null {
    if (!input) return null;
    const value = input.trim();
    if (!value) return null;

    let id: string | null = null;
    try {
        const url = new URL(
            value.startsWith('http') ? value : `https://${value}`
        );
        const host = url.hostname.replace(/^www\./, '').toLowerCase();

        if (host === 'youtu.be') {
            id = url.pathname.slice(1).split('/')[0] ?? null;
        } else if (
            host === 'youtube.com' ||
            host === 'm.youtube.com' ||
            host === 'youtube-nocookie.com' ||
            host === 'www.youtube-nocookie.com'
        ) {
            if (url.pathname === '/watch') {
                id = url.searchParams.get('v');
            } else if (url.pathname.startsWith('/embed/')) {
                id = url.pathname.split('/')[2] ?? null;
            } else if (url.pathname.startsWith('/shorts/')) {
                id = url.pathname.split('/')[2] ?? null;
            }
        }
    } catch {
        return null;
    }

    return id && VIDEO_ID.test(id) ? id : null;
}

export function youtubeEmbedUrl(videoId: string): string {
    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
}
