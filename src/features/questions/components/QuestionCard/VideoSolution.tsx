import {
    PlayIcon,
    ThumbsDownIcon,
    ThumbsUpIcon,
    XIcon,
} from '@phosphor-icons/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAuthStore } from '@/app/stores/useAuthStore';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { supabase } from '@/shared/utils/supabaseClient';
import {
    formatClipRange,
    parseYouTubeSegment,
    youtubeEmbedUrl,
} from '../../utils/youtube';

type Feedback = {
    helpful: number;
    not_helpful: number;
    my_vote: number;
};

const AD_NOTE_KEY = 'gatequest-video-ad-note-dismissed';
const VOTE_DELAY_MS = 10_000;

export function VideoSolution({
    question,
}: {
    question: { id: string; explanation: string };
}) {
    const user = useAuthStore((s) => s.user);
    const segment = parseYouTubeSegment(question.explanation);
    const videoId = segment?.videoId ?? null;
    const clipLabel = formatClipRange(segment);
    const [loaded, setLoaded] = useState(false);
    const [feedback, setFeedback] = useState<Feedback>({
        helpful: 0,
        not_helpful: 0,
        my_vote: 0,
    });
    const [pendingVote, setPendingVote] = useState<number | null>(null);
    const pendingRef = useRef<number | null>(null);
    const [adNoteVisible, setAdNoteVisible] = useState(() => {
        try {
            return localStorage.getItem(AD_NOTE_KEY) !== 'true';
        } catch {
            return true;
        }
    });
    const [suggesting, setSuggesting] = useState(false);
    const [suggestUrl, setSuggestUrl] = useState('');

    useEffect(() => {
        if (!user || user.id === '1') return;
        let cancelled = false;
        void supabase
            .rpc('get_video_feedback', { p_question_id: question.id })
            .then(({ data, error }) => {
                if (!cancelled && !error && data) {
                    setFeedback(data as unknown as Feedback);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [question.id, user?.id]);

    const flushVote = useCallback(async () => {
        const vote = pendingRef.current;
        if (vote === null) return;
        pendingRef.current = null;
        setPendingVote(null);
        const { data, error } = await supabase.rpc('set_video_feedback', {
            p_question_id: question.id,
            p_vote: vote,
        });
        if (error) {
            toast.error('Could not save your feedback.');
            return;
        }
        if (data) setFeedback(data as unknown as Feedback);
    }, [question.id]);

    useEffect(() => {
        if (pendingVote === null) return;
        const timer = window.setTimeout(() => void flushVote(), VOTE_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, [pendingVote, flushVote]);

    useEffect(() => {
        const flushOnLeave = () => {
            if (pendingRef.current !== null) void flushVote();
        };
        document.addEventListener('visibilitychange', flushOnLeave);
        window.addEventListener('pagehide', flushOnLeave);
        return () => {
            flushOnLeave();
            document.removeEventListener('visibilitychange', flushOnLeave);
            window.removeEventListener('pagehide', flushOnLeave);
        };
    }, [flushVote]);

    const vote = (value: 1 | -1) => {
        if (!user || user.id === '1') {
            toast.error('Log in to rate video solutions.');
            return;
        }
        const current = pendingVote ?? feedback.my_vote;
        const next = current === value ? 0 : value;
        pendingRef.current = next;
        setPendingVote(next);
        setFeedback((prev) => ({ ...prev, my_vote: next }));
    };

    const suggest = async () => {
        if (!user || user.id === '1') {
            toast.error('Log in to suggest a video.');
            return;
        }
        const { data, error } = await supabase.rpc('suggest_video', {
            p_question_id: question.id,
            p_url: suggestUrl.trim(),
        });
        if (error) {
            toast.error('Could not submit the suggestion.');
            return;
        }
        const result = data as { error?: string; status?: string } | null;
        if (result?.error === 'invalid_url') {
            toast.error('Please paste a valid YouTube link.');
            return;
        }
        if (result?.error === 'already_suggested') {
            toast.error('You already suggested a video for this question.');
            return;
        }
        toast.success('Thanks! Your suggestion was sent for review.');
        setSuggestUrl('');
        setSuggesting(false);
    };

    const dismissAdNote = () => {
        setAdNoteVisible(false);
        try {
            localStorage.setItem(AD_NOTE_KEY, 'true');
        } catch {
            // Non-persistent is fine.
        }
    };

    const suggestionForm = (
        <div className="flex flex-col gap-2 sm:flex-row">
            <Input
                value={suggestUrl}
                onChange={(e) => setSuggestUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                aria-label="Suggested YouTube link"
                className="rounded-none"
            />
            <Button
                className="shrink-0 rounded-none"
                disabled={!suggestUrl.trim()}
                onClick={() => void suggest()}
            >
                Send suggestion
            </Button>
        </div>
    );

    return (
        <div className="space-y-3">
            {videoId ? (
                <>
                    {adNoteVisible && (
                        <div className="flex flex-wrap items-center justify-between  border border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
                            <button
                                type="button"
                                onClick={dismissAdNote}
                                aria-label="Dismiss ad blocker note"
                                className="ml-auto hover:text-foreground"
                            >
                                <XIcon size={12} />
                            </button>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span>
                                    YouTube may show ads. You can use an ad
                                    blocker:
                                </span>
                                <a
                                    href="https://ublockorigin.com/"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-bold text-primary hover:underline"
                                >
                                    uBlock Origin
                                </a>
                                <span>|</span>
                                <a
                                    href="https://chromewebstore.google.com/detail/ublock-origin-lite/ddkjiahejlhfcafbddmgiahcphecmpfh"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-bold text-primary hover:underline"
                                >
                                    uBlock Origin Lite (for Chrome)
                                </a>
                            </div>
                        </div>
                    )}

                    {clipLabel && (
                        <p className="inline-flex border border-primary/30 bg-primary/10 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-primary">
                            Clip {clipLabel}
                        </p>
                    )}

                    {loaded ? (
                        <div className="aspect-video w-full overflow-hidden border border-border">
                            <iframe
                                className="h-full w-full"
                                src={youtubeEmbedUrl(videoId, segment)}
                                title="Video solution"
                                loading="lazy"
                                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            />
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setLoaded(true)}
                            className="flex aspect-video w-full flex-col items-center justify-center gap-2 border border-border bg-muted/40 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                        >
                            <PlayIcon
                                size={36}
                                weight="fill"
                                className="text-primary"
                            />
                            <span className="text-sm font-bold uppercase tracking-wider">
                                Play video solution
                            </span>
                        </button>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            size="sm"
                            variant={
                                feedback.my_vote === 1 ? 'default' : 'outline'
                            }
                            className="rounded-none"
                            onClick={() => vote(1)}
                        >
                            <ThumbsUpIcon size={14} className="mr-1.5" />
                            {feedback.helpful}
                        </Button>
                        <Button
                            size="sm"
                            variant={
                                feedback.my_vote === -1
                                    ? 'destructive'
                                    : 'outline'
                            }
                            className="rounded-none"
                            onClick={() => vote(-1)}
                        >
                            <ThumbsDownIcon size={14} className="mr-1.5" />
                            {feedback.not_helpful}
                        </Button>
                    </div>
                </>
            ) : (
                <div className="flex min-h-32 flex-col items-center justify-center gap-2 border border-dashed border-border bg-muted/30 px-4 py-6 text-center">
                    <PlayIcon size={28} className="text-muted-foreground" />
                    <p className="text-sm font-semibold text-foreground">
                        No video solution yet
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Know a good one? Suggest a YouTube video below.
                    </p>
                </div>
            )}

            <Button
                size="sm"
                variant="ghost"
                className="rounded-none text-muted-foreground"
                onClick={() => setSuggesting((v) => !v)}
            >
                {videoId ? 'Suggest a better video' : 'Suggest a video'}
            </Button>
            {suggesting && suggestionForm}
        </div>
    );
}
