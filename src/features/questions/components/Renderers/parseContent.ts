/** TikZ arrives from scraped HTML, sometimes with escaped tags/entities. */

/**
 * Normalize escaped TikZ wrapper tags without decoding the entire HTML.
 * This allows both <tikz> and &lt;tikz&gt; formats.
 */
const normalizeTikzTags = (value: string): string =>
    value.replace(/&lt;(\/?)tikz\s*&gt;/gi, '<$1tikz>');

/**
 * Decode HTML entities inside extracted TikZ source.
 * Decode &amp; last to avoid accidentally decoding nested entities twice.
 */
const decodeTikzContent = (value: string): string =>
    value
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#0*39;|&apos;/gi, "'")
        .replace(/&nbsp;/gi, ' ')
        .replace(/\u00a0/g, ' ')
        .replace(/&amp;/gi, '&')
        .trim();

/**
 * Find the earliest occurrence of a token.
 */
const findNext = (text: string, tokens: string[]): number => {
    const positions = tokens
        .map((token) => text.indexOf(token))
        .filter((position) => position !== -1);

    return positions.length > 0 ? Math.min(...positions) : -1;
};

const parseContent = (text: string) => {
    const segments: Array<{
        type: string;
        content?: string;
        language?: string;
        alt?: string;
        src?: string;
    }> = [];

    // Normalize only escaped TikZ wrapper tags.
    let remainingText = normalizeTikzTags(text);

    while (remainingText.length > 0) {
        // Find the next special tokens.
        const tikzOpenRegex = /<tikz\b[^>]*>/i;
        const tikzOpenMatch = tikzOpenRegex.exec(remainingText);
        const nextTikz = tikzOpenMatch?.index ?? -1;

        const nextCodeBlock = remainingText.indexOf('```');
        const nextBlockMath = remainingText.indexOf('$$');
        const nextInlineMath = remainingText.indexOf('$');
        const nextInlineCode = remainingText.indexOf('`');

        const nextLineBreak = findNext(remainingText, [
            '<br>',
            '<br/>',
            '<br />',
        ]);

        const nextImage = remainingText.indexOf('![');

        // Determine which token comes first.
        let tokenType: string | null = null;
        let tokenPos = -1;

        const considerToken = (position: number, type: string) => {
            if (position !== -1 && (tokenPos === -1 || position < tokenPos)) {
                tokenPos = position;
                tokenType = type;
            }
        };

        // TikZ must be recognized before parsing its internal LaTeX.
        considerToken(nextTikz, 'tikz');

        // Fenced code blocks.
        considerToken(nextCodeBlock, 'code');

        // Block math must take precedence over inline math.
        considerToken(nextBlockMath, 'blockMath');

        // Inline math, excluding delimiters belonging to $$.
        if (nextInlineMath !== -1) {
            const isPartOfBlockMath =
                remainingText[nextInlineMath + 1] === '$' ||
                remainingText[nextInlineMath - 1] === '$';

            if (!isPartOfBlockMath) {
                considerToken(nextInlineMath, 'math');
            }
        }

        // Inline code, excluding fenced code blocks.
        if (nextInlineCode !== -1) {
            const isTriple = remainingText.startsWith('```', nextInlineCode);

            if (!isTriple) {
                considerToken(nextInlineCode, 'inlineCode');
            }
        }

        considerToken(nextLineBreak, 'lineBreak');
        considerToken(nextImage, 'image');

        // No more special tokens.
        if (tokenType === null) {
            segments.push({
                type: 'text',
                content: remainingText,
            });
            break;
        }

        // Add text preceding the token.
        if (tokenPos > 0) {
            segments.push({
                type: 'text',
                content: remainingText.substring(0, tokenPos),
            });
        }

        // -----------------------------------------
        // TikZ
        // -----------------------------------------
        if (tokenType === 'tikz') {
            const openLength = tikzOpenMatch![0].length;
            const contentStart = tokenPos + openLength;

            const remaining = remainingText.substring(contentStart);

            const closeMatch = /<\/tikz\s*>/i.exec(remaining);

            if (!closeMatch) {
                segments.push({
                    type: 'text',
                    content: remainingText.substring(tokenPos),
                });
                break;
            }

            const block = remaining.substring(0, closeMatch.index);

            // Extract TikZ source from script element if present.
            const scriptMatch =
                /<script\b[^>]*type=["']text\/tikz["'][^>]*>([\s\S]*?)<\/script>/i.exec(
                    block
                );

            const raw = scriptMatch?.[1] ?? block;

            segments.push({
                type: 'tikz',
                content: decodeTikzContent(raw),
            });

            remainingText = remaining.substring(
                closeMatch.index + closeMatch[0].length
            );
        }

        // -----------------------------------------
        // Fenced code blocks
        // -----------------------------------------
        else if (tokenType === 'code') {
            const endPos = remainingText.indexOf('```', tokenPos + 3);

            if (endPos === -1) {
                segments.push({
                    type: 'text',
                    content: remainingText.substring(tokenPos),
                });
                break;
            }

            const codeBlock = remainingText.substring(tokenPos, endPos + 3);

            let language = '';

            const firstLineEnd = codeBlock.indexOf('\n');

            if (firstLineEnd !== -1) {
                language = codeBlock.substring(3, firstLineEnd).trim();
            }

            segments.push({
                type: 'code',
                content: codeBlock,
                language,
            });

            remainingText = remainingText.substring(endPos + 3);
        }

        // -----------------------------------------
        // Block math
        // -----------------------------------------
        else if (tokenType === 'blockMath') {
            const endPos = remainingText.indexOf('$$', tokenPos + 2);

            if (endPos === -1) {
                segments.push({
                    type: 'text',
                    content: remainingText.substring(tokenPos),
                });
                break;
            }

            const mathContent = remainingText.substring(tokenPos + 2, endPos);

            segments.push({
                type: 'blockMath',
                content: mathContent,
            });

            remainingText = remainingText.substring(endPos + 2);
        }

        // -----------------------------------------
        // Inline math
        // -----------------------------------------
        else if (tokenType === 'math') {
            const endPos = remainingText.indexOf('$', tokenPos + 1);

            if (endPos === -1) {
                segments.push({
                    type: 'text',
                    content: remainingText.substring(tokenPos),
                });
                break;
            }

            const mathContent = remainingText.substring(tokenPos + 1, endPos);

            segments.push({
                type: 'math',
                content: mathContent,
            });

            remainingText = remainingText.substring(endPos + 1);
        }

        // -----------------------------------------
        // Inline code
        // -----------------------------------------
        else if (tokenType === 'inlineCode') {
            const endPos = remainingText.indexOf('`', tokenPos + 1);

            if (endPos === -1) {
                segments.push({
                    type: 'text',
                    content: remainingText.substring(tokenPos),
                });
                break;
            }

            const inlineCode = remainingText.substring(tokenPos + 1, endPos);

            segments.push({
                type: 'inlineCode',
                content: inlineCode,
            });

            remainingText = remainingText.substring(endPos + 1);
        }

        // -----------------------------------------
        // HTML line breaks
        // -----------------------------------------
        else if (tokenType === 'lineBreak') {
            segments.push({
                type: 'lineBreak',
            });

            const match = /^<br\s*\/?>/i.exec(
                remainingText.substring(tokenPos)
            );

            remainingText = remainingText.substring(
                tokenPos + (match?.[0].length ?? 4)
            );
        }

        // -----------------------------------------
        // Markdown images
        // -----------------------------------------
        else if (tokenType === 'image') {
            const closeBracketPos = remainingText.indexOf('](', tokenPos);

            if (closeBracketPos === -1) {
                segments.push({
                    type: 'text',
                    content: remainingText.substring(tokenPos, tokenPos + 2),
                });

                remainingText = remainingText.substring(tokenPos + 2);
                continue;
            }

            const closeParenPos = remainingText.indexOf(
                ')',
                closeBracketPos + 2
            );

            if (closeParenPos === -1) {
                segments.push({
                    type: 'text',
                    content: remainingText.substring(
                        tokenPos,
                        closeBracketPos + 2
                    ),
                });

                remainingText = remainingText.substring(closeBracketPos + 2);

                continue;
            }

            const alt = remainingText.substring(tokenPos + 2, closeBracketPos);

            const src = remainingText.substring(
                closeBracketPos + 2,
                closeParenPos
            );

            segments.push({
                type: 'image',
                alt,
                src,
            });

            remainingText = remainingText.substring(closeParenPos + 1);
        }
    }

    return segments;
};

export default parseContent;
