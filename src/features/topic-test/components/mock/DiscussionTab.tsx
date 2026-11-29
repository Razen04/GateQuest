import {
    ArrowBendUpLeftIcon,
    FlagIcon,
    TrashIcon,
} from '@phosphor-icons/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '@/app/stores/useAuthStore';
import { TieredAvatar } from '@/shared/components/TieredAvatar';
import { Button } from '@/shared/components/ui/button';
import { Textarea } from '@/shared/components/ui/textarea';
import {
    containsProfanity,
    maskProfanity,
} from '@/shared/utils/discussionFilter';
import {
    DISCUSSION_REPORT_REASONS,
    type DiscussionReportReason,
    deleteMockDiscussion,
    getMockDiscussions,
    type MockDiscussionPost,
    postMockDiscussion,
    reportMockDiscussion,
} from '../../api/mockDiscussion';
import { formatDateTime } from '../../utils/mockFormat';
import { DiscussionText } from './discussionText';

const MAX_LENGTH = 1000;
const PAGE_SIZE = 20;

const errorMessage = (error: unknown) => {
    if (typeof error === 'object' && error !== null && 'message' in error) {
        return String((error as { message: unknown }).message);
    }
    return error instanceof Error ? error.message : 'Something went wrong.';
};

type DiscussionTabProps = {
    mockId: string;
    testId: string;
    questionCount: number;
    /** Beta mocks and donors may follow #N links into Review Solutions. */
    analysisUnlocked: boolean;
};

export function DiscussionTab({
    mockId,
    testId,
    questionCount,
    analysisUnlocked,
}: DiscussionTabProps) {
    const user = useAuthStore((s) => s.user);

    const [posts, setPosts] = useState<MockDiscussionPost[]>([]);
    const [archived, setArchived] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [body, setBody] = useState('');
    const [replyTo, setReplyTo] = useState<number | null>(null);
    const [replyBody, setReplyBody] = useState('');
    const [reportingId, setReportingId] = useState<number | null>(null);

    const load = useCallback(
        async (cursor: number | null = null) => {
            try {
                const res = await getMockDiscussions(mockId, cursor, PAGE_SIZE);
                setArchived(res.archived);
                setPosts((prev) =>
                    cursor === null ? res.posts : [...prev, ...res.posts]
                );
            } catch (error) {
                toast.error(errorMessage(error));
            } finally {
                setLoading(false);
                setLoadingMore(false);
            }
        },
        [mockId]
    );

    useEffect(() => {
        void load();
    }, [load]);

    const submit = async (parentId: number | null, text: string) => {
        const trimmed = text.trim();
        if (!trimmed || !user?.id || archived) return;
        if (trimmed.length > MAX_LENGTH) {
            toast.error(`Comments are limited to ${MAX_LENGTH} characters.`);
            return;
        }
        if (containsProfanity(trimmed)) {
            toast.error('Please remove inappropriate language before posting.');
            return;
        }
        setSubmitting(true);
        try {
            await postMockDiscussion({
                mockId,
                parentId,
                body: trimmed,
                userId: user.id,
            });
            await load();
            setBody('');
            setReplyBody('');
            setReplyTo(null);
            toast.success('Comment posted.');
        } catch (error) {
            toast.error(errorMessage(error));
        } finally {
            setSubmitting(false);
        }
    };

    const remove = async (id: number) => {
        try {
            await deleteMockDiscussion(id);
            await load();
            toast.success('Comment deleted.');
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const report = async (id: number, reason: DiscussionReportReason) => {
        try {
            await reportMockDiscussion(id, reason);
            setReportingId(null);
            await load();
            toast.success('Report submitted. The comment is now hidden.');
        } catch (error) {
            toast.error(errorMessage(error));
        }
    };

    const roots = useMemo(
        () => posts.filter((post) => post.parent_id === null),
        [posts]
    );
    const repliesByParent = useMemo(() => {
        const map = new Map<number, MockDiscussionPost[]>();
        posts
            .filter((post) => post.parent_id !== null)
            .forEach((post) => {
                const list = map.get(post.parent_id as number) ?? [];
                list.push(post);
                map.set(post.parent_id as number, list);
            });
        return map;
    }, [posts]);
    const cursor = roots.length
        ? Math.min(...roots.map((post) => post.id))
        : null;

    const renderPost = (post: MockDiscussionPost, isReply = false) => (
        <div
            key={post.id}
            id={isReply ? undefined : `discussion-${post.id}`}
            className={isReply ? 'border-l-2 border-border pl-4' : ''}
        >
            <div className="border border-border bg-card/60 p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex gap-2 items-center">
                        <TieredAvatar
                            src={post.author_avatar}
                            alt={post.author_name || 'Deleted-User'}
                            tier={post.author_tier}
                            animated={false}
                            className="h-7 w-7 shrink-0"
                            fallback={
                                <span className="font-bold text-xs">
                                    {(post.author_name || 'D').charAt(0)}
                                </span>
                            }
                        />
                        <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-foreground">
                                {post.author_name || 'Deleted-User'}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                                {post.author_username
                                    ? `@${post.author_username} · `
                                    : ''}
                                {formatDateTime(post.created_at)}
                            </p>
                        </div>
                    </div>
                    {!archived && (
                        <div className="flex shrink-0 items-center gap-1">
                            {!isReply && (
                                <button
                                    type="button"
                                    title="Reply"
                                    aria-label="Reply"
                                    onClick={() => {
                                        setReplyTo(
                                            replyTo === post.id ? null : post.id
                                        );
                                        setReplyBody('');
                                    }}
                                    className="p-1 text-muted-foreground hover:text-chart-1"
                                >
                                    <ArrowBendUpLeftIcon size={13} />
                                </button>
                            )}
                            {post.is_mine && (
                                <button
                                    type="button"
                                    title="Delete"
                                    aria-label="Delete"
                                    onClick={() => void remove(post.id)}
                                    className="p-1 text-muted-foreground hover:text-destructive"
                                >
                                    <TrashIcon size={13} />
                                </button>
                            )}
                            <button
                                type="button"
                                title="Report"
                                aria-label="Report"
                                onClick={() =>
                                    setReportingId(
                                        reportingId === post.id ? null : post.id
                                    )
                                }
                                className="p-1 text-muted-foreground hover:text-destructive"
                            >
                                <FlagIcon size={13} />
                            </button>
                        </div>
                    )}
                </div>

                <p className="text-sm text-foreground">
                    <DiscussionText
                        text={maskProfanity(post.body)}
                        testId={testId}
                        questionCount={questionCount}
                        canFollowQuestion={analysisUnlocked}
                    />
                </p>

                {reportingId === post.id && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {DISCUSSION_REPORT_REASONS.map((reason) => (
                            <Button
                                key={reason}
                                size="sm"
                                variant="outline"
                                className="rounded-none text-[10px] uppercase"
                                onClick={() => void report(post.id, reason)}
                            >
                                {reason.replace('_', ' ')}
                            </Button>
                        ))}
                    </div>
                )}

                {replyTo === post.id && (
                    <div className="mt-3 space-y-2">
                        <Textarea
                            value={replyBody}
                            onChange={(e) => setReplyBody(e.target.value)}
                            placeholder="Write a reply…"
                            className="rounded-none"
                            maxLength={MAX_LENGTH}
                            rows={3}
                        />
                        <div className="flex items-center gap-2">
                            <Button
                                size="sm"
                                className="rounded-none"
                                disabled={submitting || !replyBody.trim()}
                                onClick={() => void submit(post.id, replyBody)}
                            >
                                Reply
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                className="rounded-none"
                                onClick={() => setReplyTo(null)}
                            >
                                Cancel
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <section className="space-y-6">
            <p className="text-xs text-muted-foreground">
                Discuss the paper in general. Use <strong>#34</strong> to
                reference a question and <strong>@username</strong> to mention
                someone. Be respectful — breaking the rules can lead to a
                permanent account deletion. Only users who completed this mock
                can comment.
            </p>

            {archived && (
                <div className="border border-chart-4/30 bg-chart-4/5 p-3 text-xs text-chart-4">
                    This discussion is archived and read-only.
                </div>
            )}

            {!archived && (
                <div className="space-y-2 bg-card/60 p-4">
                    <Textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        placeholder="Share your thoughts about this mock…"
                        maxLength={MAX_LENGTH}
                        rows={3}
                        className="rounded-none"
                    />
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-[10px] text-muted-foreground">
                            {body.length}/{MAX_LENGTH}
                        </span>
                        <Button
                            className="rounded-none"
                            disabled={submitting || !body.trim()}
                            onClick={() => void submit(null, body)}
                        >
                            Post Comment
                        </Button>
                    </div>
                </div>
            )}

            {loading ? (
                <p className="text-sm text-muted-foreground">
                    Loading discussion…
                </p>
            ) : roots.length === 0 ? (
                <div className="border border-border bg-card/60 p-8 text-center text-sm text-muted-foreground">
                    No comments yet. Start the discussion.
                </div>
            ) : (
                <div className="space-y-4">
                    {roots.map((root) => (
                        <div key={root.id} className="space-y-3">
                            {renderPost(root)}
                            {(repliesByParent.get(root.id) ?? []).map((reply) =>
                                renderPost(reply, true)
                            )}
                        </div>
                    ))}
                </div>
            )}

            {!loading && posts.length >= PAGE_SIZE && (
                <Button
                    variant="outline"
                    className="w-full rounded-none"
                    disabled={loadingMore}
                    onClick={() => void load(cursor)}
                >
                    {loadingMore ? 'Loading…' : 'Load more comments'}
                </Button>
            )}
        </section>
    );
}
