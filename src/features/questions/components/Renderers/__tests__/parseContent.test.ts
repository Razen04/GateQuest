import { describe, expect, it } from 'vitest';
import parseContent from '../parseContent';

describe('parseContent TikZ support', () => {
    it('extracts TikZ code from a script wrapper', () => {
        const input =
            'Before<br><tikz><script type="text/tikz">\\begin{tikzpicture}\\node {50};\\end{tikzpicture}</script></tikz><br>After';
        const segments = parseContent(input);

        const tikz = segments.find((segment) => segment.type === 'tikz');
        expect(tikz?.content).toBe(
            '\\begin{tikzpicture}\\node {50};\\end{tikzpicture}'
        );
        expect(segments.some((segment) => segment.type === 'lineBreak')).toBe(
            true
        );
    });

    it('decodes HTML entities in TikZ code', () => {
        const segments = parseContent(
            '<tikz><script type="text/tikz">\\draw (0,0)--(1,1); &amp; \\node {A &lt; B};</script></tikz>'
        );
        expect(segments[0]?.content).toBe(
            '\\draw (0,0)--(1,1); & \\node {A < B};'
        );
    });

    it('keeps an unclosed TikZ block as text', () => {
        const segments = parseContent('Text <tikz>\\node {50};');
        expect(segments.some((segment) => segment.type === 'tikz')).toBe(false);
        expect(segments.at(-1)?.content).toContain('\\node {50};');
    });
});
