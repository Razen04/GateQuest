import { Clock } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { Line, LineChart, ResponsiveContainer } from 'recharts';
import { formatCountdown } from '@/features/topic-test/utils/mockFormat';
import type { StudyTimeSummary } from '@/shared/types/Stats';
import { itemVariants } from '@/shared/utils/motionVariants';
import {
    STUDY_TREND_STROKE,
    STUDY_TREND_TEXT,
    type StudyTrend,
    studyTrend,
} from '../utils/studyTrend';

const deltaText = (today: number, yesterday: number, trend: StudyTrend) => {
    if (yesterday === 0) return 'First day of tracking';
    if (trend === 'flat') return 'Same as yesterday';
    const pct = Math.round((Math.abs(today - yesterday) / yesterday) * 100);
    return `${trend === 'up' ? '↑' : '↓'} ${formatCountdown(Math.abs(today - yesterday))} · ${pct}% vs yesterday`;
};

export function StudyTimeStatCard({
    studyTime,
}: {
    studyTime: StudyTimeSummary;
}) {
    const peerVisible = studyTime.peerCount >= 10;
    const trend = studyTrend(
        studyTime.todaySeconds,
        studyTime.yesterdaySeconds
    );
    const chartData = studyTime.week.map((entry) => ({
        day: entry.day,
        minutes: Math.round(entry.seconds / 60),
    }));

    return (
        <motion.div
            variants={itemVariants}
            className="relative overflow-hidden border border-border bg-card/80 p-4 shadow-sm backdrop-blur-xl"
        >
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-foreground/[0.035] to-transparent" />
            <div className="relative flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center">
                    <div className="mr-3 flex h-12 w-12 shrink-0 items-center justify-center border border-border/70 bg-chart-2/10 text-chart-2 backdrop-blur-md">
                        <Clock size={24} weight="duotone" />
                    </div>
                    <div className="min-w-0">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                            Study Time Today
                        </p>
                        <p className="text-2xl font-black text-card-foreground">
                            {formatCountdown(studyTime.todaySeconds)}
                        </p>
                    </div>
                </div>

                {chartData.length > 1 && (
                    <div className="h-10 w-24 shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={chartData}
                                margin={{
                                    top: 4,
                                    right: 2,
                                    bottom: 4,
                                    left: 2,
                                }}
                            >
                                <Line
                                    type="monotone"
                                    dataKey="minutes"
                                    stroke={STUDY_TREND_STROKE[trend]}
                                    strokeWidth={2}
                                    dot={false}
                                    isAnimationActive={false}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>
            <p className={`relative mt-3 text-xs ${STUDY_TREND_TEXT[trend]}`}>
                {deltaText(
                    studyTime.todaySeconds,
                    studyTime.yesterdaySeconds,
                    trend
                )}
            </p>
            {peerVisible && (
                <p className="relative mt-1 text-[11px] text-muted-foreground">
                    Branch avg {formatCountdown(studyTime.peerTodayAvg)} · you
                    are in the top{' '}
                    {Math.max(1, Math.round(100 - studyTime.percentile))}%
                </p>
            )}
        </motion.div>
    );
}
