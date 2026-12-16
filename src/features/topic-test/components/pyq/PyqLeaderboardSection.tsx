import { TrophyIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/app/stores/useAuthStore';
import ModernLoader from '@/shared/components/ModernLoader';
import { Button } from '@/shared/components/ui/button';
import type {
    PyqLeaderboardEntry,
    PyqLeaderboardResponse,
} from '@/shared/types/pyq';
import { getPyqPaperLeaderboard } from '../../api/topicTest';
import { fmtNum, formatCountdown } from '../../utils/mockFormat';
import { LeaderboardAvatar } from '../mock/leaderboard/LeaderboardAvatar';
import { RankBadge } from '../mock/leaderboard/RankBadge';

type LeaderboardState = PyqLeaderboardResponse | { error: string } | null;

interface PyqLeaderboardSectionProps {
    paperId: string;
    durationSeconds?: number;
    label?: string | null;
}

/** PYQ paper leaderboard shown on the result page. Same rules as mock boards. */
export function PyqLeaderboardSection({
    paperId,
    durationSeconds,
    label,
}: PyqLeaderboardSectionProps) {
    const userId = useAuthStore((s) => s.user?.id);
    const [data, setData] = useState<LeaderboardState>(null);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            setData(await getPyqPaperLeaderboard(paperId, durationSeconds));
        } catch (err) {
            console.error('[PyqLeaderboardSection] fetch failed:', err);
            setData({ error: 'fetch_failed' });
        } finally {
            setLoading(false);
        }
    }, [paperId, durationSeconds]);

    useEffect(() => {
        void fetchData();
    }, [fetchData]);

    if (loading && !data) {
        return (
            <div className="border border-border bg-card/60 p-8 text-center text-sm text-muted-foreground animate-pulse">
                Loading leaderboard…
            </div>
        );
    }
    if (!data) return <ModernLoader />;

    if ('error' in data) {
        return (
            <div className="border border-border bg-card/60 p-8 text-center">
                <p className="text-sm text-destructive mb-4">
                    Failed to load leaderboard.
                </p>
                <Button
                    variant="outline"
                    onClick={() => void fetchData()}
                    className="rounded-none"
                >
                    Retry
                </Button>
            </div>
        );
    }

    const { top, my_rank, total_participants } = data;
    const myEntry =
        my_rank == null ? null : top.find((e) => e.rank === my_rank);
    const visible = expanded ? top : top.slice(0, 10);
    const showHiddenMyEntry =
        myEntry != null && !visible.some((e) => e.rank === myEntry.rank);

    const renderRow = (entry: PyqLeaderboardEntry) => {
        const isMe = entry.user_id === userId;
        return (
            <tr
                key={entry.user_id}
                className={`border-t border-border transition-colors ${
                    isMe ? 'bg-chart-1/5' : 'hover:bg-muted/20'
                }`}
            >
                <td className="px-3 py-2.5">
                    <RankBadge rank={entry.rank} />
                </td>
                <td className="px-4 py-3">
                    <Link
                        to={entry.username ? `/u/${entry.username}` : '#'}
                        onClick={(e) => {
                            if (!entry.username) e.preventDefault();
                        }}
                        className="flex items-center gap-2.5 min-w-0 hover:opacity-80 transition-opacity"
                    >
                        <LeaderboardAvatar entry={entry} />
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                                <span className="font-medium text-foreground truncate">
                                    {entry.name ||
                                        entry.username ||
                                        'Anonymous'}
                                </span>
                                {isMe && (
                                    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-chart-1 text-white shrink-0">
                                        You
                                    </span>
                                )}
                            </div>
                            {entry.username && entry.name && (
                                <p className="text-[11px] text-muted-foreground truncate">
                                    @{entry.username}
                                </p>
                            )}
                        </div>
                    </Link>
                </td>
                <td className="px-3 py-2.5 text-right font-mono font-bold text-foreground">
                    {fmtNum(entry.score)}
                </td>
                <td className="px-3 py-2.5 text-right font-mono text-muted-foreground hidden sm:table-cell">
                    {formatCountdown(entry.time_seconds)}
                </td>
            </tr>
        );
    };

    return (
        <div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
                <div>
                    <h2 className="text-xl font-bold text-foreground">
                        Leaderboard
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        {data.paper_label || label || paperId} ·{' '}
                        {total_participants} participant
                        {total_participants === 1 ? '' : 's'} · ranked by score,
                        tiebreak by time
                    </p>
                </div>
                {my_rank != null && (
                    <div className="border border-chart-1 bg-chart-1/5 px-4 py-2 inline-flex items-center gap-2">
                        <TrophyIcon
                            size={16}
                            weight="fill"
                            className="text-chart-1"
                        />
                        <span className="text-xs uppercase tracking-wider text-muted-foreground">
                            Your rank
                        </span>
                        <span className="font-mono font-bold text-chart-1">
                            #{my_rank}
                            {my_rank > 100 && ` / ${total_participants}`}
                        </span>
                    </div>
                )}
            </div>

            {my_rank == null && (
                <div className="border border-border bg-muted/40 p-3 mb-4 text-xs text-muted-foreground">
                    You don't appear on this leaderboard — you haven't completed
                    a first attempt for this paper. Re-attempts don't count
                    toward the leaderboard.
                </div>
            )}

            {top.length === 0 ? (
                <div className="border border-border bg-card/60 p-8 text-center text-sm text-muted-foreground">
                    No ranked participants yet.
                </div>
            ) : (
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="border border-border overflow-hidden"
                >
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 text-muted-foreground border-b border-border">
                            <tr>
                                <th className="text-left px-3 py-2.5 font-bold uppercase tracking-wider text-[10px] w-14">
                                    Rank
                                </th>
                                <th className="text-left px-3 py-2.5 font-bold uppercase tracking-wider text-[10px]">
                                    User
                                </th>
                                <th className="text-right px-3 py-2.5 font-bold uppercase tracking-wider text-[10px] w-20">
                                    Score
                                </th>
                                <th className="text-right px-3 py-2.5 font-bold uppercase tracking-wider text-[10px] w-24 hidden sm:table-cell">
                                    Time
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {visible.map(renderRow)}
                            {showHiddenMyEntry && myEntry && (
                                <tr className="bg-chart-1/10 border-t border-chart-1/30">
                                    <td className="px-3 py-2.5" colSpan={4}>
                                        <div className="flex items-center gap-2 text-xs text-chart-1">
                                            <span>Your position:</span>
                                            <RankBadge rank={myEntry.rank} />
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </motion.div>
            )}

            {top.length > 10 && (
                <div className="flex justify-center mt-4">
                    <Button
                        variant="outline"
                        onClick={() => setExpanded((v) => !v)}
                        className="rounded-none"
                    >
                        {expanded ? 'Show top 10' : 'View full leaderboard'}
                    </Button>
                </div>
            )}
            {my_rank != null && my_rank > 100 && (
                <p className="text-xs text-muted-foreground mt-3 text-center">
                    You're ranked #{my_rank} of {total_participants}. Only the
                    top 100 are shown above.
                </p>
            )}
        </div>
    );
}
