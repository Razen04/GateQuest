import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { DiscussionText } from '../discussionText';

const renderText = (
    text: string,
    canFollowQuestion: boolean,
    questionCount = 65
) =>
    render(
        <MemoryRouter>
            <DiscussionText
                text={text}
                testId="mock-1"
                questionCount={questionCount}
                canFollowQuestion={canFollowQuestion}
            />
        </MemoryRouter>
    );

describe('DiscussionText', () => {
    it('links #N to the question review for donors', () => {
        const { container } = renderText('See #34 please', true);
        const link = container.querySelector('a');
        expect(link?.getAttribute('href')).toBe('/topic-test-review/mock-1/33');
        expect(link?.textContent).toBe('#34');
    });

    it('links #N to /donate for non-donors on non-beta mocks', () => {
        const { container } = renderText('See #34 please', false);
        const link = container.querySelector('a');
        expect(link?.getAttribute('href')).toBe('/donate');
        expect(link?.textContent).toContain('#34');
    });

    it('links @username to the profile', () => {
        const { container } = renderText('Thanks @razen', true);
        const link = container.querySelector('a');
        expect(link?.getAttribute('href')).toBe('/u/razen');
        expect(link?.textContent).toBe('@razen');
    });

    it('leaves out-of-range question numbers as plain text', () => {
        const { container } = renderText('See #999', true, 65);
        expect(container.querySelector('a')).toBeNull();
        expect(container.textContent).toContain('#999');
    });
});
