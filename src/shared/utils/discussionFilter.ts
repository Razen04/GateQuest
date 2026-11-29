import { Filter } from 'bad-words';

// Shared client-side profanity filter. Submission is blocked when a comment
// is profane; `maskProfanity` is also applied when rendering so anything
// posted by bypassing the UI (e.g. via devtools) is still masked.
const filter = new Filter({ placeHolder: '*' });

export function containsProfanity(text: string): boolean {
    return filter.isProfane(text);
}

export function maskProfanity(text: string): string {
    return filter.clean(text);
}
