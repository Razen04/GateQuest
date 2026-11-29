import { LockIcon } from '@phosphor-icons/react';
import { Link } from 'react-router-dom';

type DiscussionTextProps = {
    text: string;
    testId: string;
    questionCount: number;
    /** Beta mocks and donors can follow question links. */
    canFollowQuestion: boolean;
};

// `#34` and `@username`, but not when they are inside another word.
const TOKEN_PATTERN = /(?<![\p{L}\p{N}_])(#\d{1,3}|@[\p{L}\p{N}_]{3,30})/gu;

/**
 * Plain-text renderer with two small shortcuts: `#N` links to that question
 * in Review Solutions, and `@username` links to the profile. For non-donors
 * on non-beta mocks, `#N` becomes a lock icon linking to /donate.
 */
export function DiscussionText({
    text,
    testId,
    questionCount,
    canFollowQuestion,
}: DiscussionTextProps) {
    const parts = text.split(TOKEN_PATTERN);

    return (
        <span className="whitespace-pre-wrap break-words">
            {parts.map((part, index) => {
                if (part.startsWith('#')) {
                    const questionNumber = Number(part.slice(1));
                    if (
                        !Number.isInteger(questionNumber) ||
                        questionNumber < 1 ||
                        questionNumber > questionCount
                    ) {
                        return <span key={index}>{part}</span>;
                    }

                    return canFollowQuestion ? (
                        <Link
                            key={index}
                            to={`/topic-test-review/${testId}/${questionNumber - 1}`}
                            className="mx-0.5 border-b border-chart-1 font-bold text-chart-1 hover:bg-chart-1/10"
                        >
                            {part}
                        </Link>
                    ) : (
                        <Link
                            key={index}
                            to="/donate"
                            title="Question links are a supporter perk"
                            className="mx-0.5 inline-flex items-center gap-0.5 border-b border-chart-4/50 font-bold text-chart-4 hover:bg-chart-4/10"
                        >
                            <LockIcon size={11} weight="fill" />
                            {part}
                        </Link>
                    );
                }

                if (part.startsWith('@')) {
                    return (
                        <Link
                            key={index}
                            to={`/u/${part.slice(1)}`}
                            className="mx-0.5 font-bold text-primary hover:underline"
                        >
                            {part}
                        </Link>
                    );
                }

                return <span key={index}>{part}</span>;
            })}
        </span>
    );
}
