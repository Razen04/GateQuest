const SAFE_SCHEMES = ['http:', 'https:', 'mailto:'];

/**
 * Users often paste `github.com/name` instead of a full URL. Turn protocol
 * relative or bare domains into a usable link, while refusing unsafe schemes.
 */
export function normalizeSocialUrl(
    value: string | null | undefined
): string | null {
    const trimmed = value?.trim();
    if (!trimmed) return null;

    const candidate = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;

    try {
        const parsed = new URL(candidate);
        if (!SAFE_SCHEMES.includes(parsed.protocol)) return null;
        return candidate;
    } catch {
        try {
            const parsed = new URL(`https://${candidate}`);
            if (!SAFE_SCHEMES.includes(parsed.protocol)) return null;
            return `https://${candidate}`;
        } catch {
            return null;
        }
    }
}
