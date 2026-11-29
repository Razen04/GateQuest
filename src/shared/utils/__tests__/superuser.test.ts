import { describe, expect, it } from 'vitest';
import { isSuperuser } from '../superuser';

describe('isSuperuser', () => {
    it('recognises the superuser tag', () => {
        expect(isSuperuser(['role:donor', 'role:superuser'])).toBe(true);
    });

    it('is false without the tag', () => {
        expect(isSuperuser(['role:donor'])).toBe(false);
        expect(isSuperuser([])).toBe(false);
        expect(isSuperuser(null)).toBe(false);
    });
});
