import { describe, expect, it } from 'vitest';
import { compileTikz, tikzHash } from '../tikzLoader';

describe('tikzLoader', () => {
    it('hashes source deterministically', () => {
        expect(tikzHash('\\node {50};')).toBe(tikzHash('\\node {50};'));
        expect(tikzHash('\\node {50};')).not.toBe(tikzHash('\\node {25};'));
    });

    it('rejects empty code', async () => {
        await expect(compileTikz('   ')).rejects.toThrow('Empty TikZ code');
    });

    it('rejects code that is too large', async () => {
        await expect(compileTikz('x'.repeat(20_001))).rejects.toThrow(
            'too large'
        );
    });
});
