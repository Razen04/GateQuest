import { Clock } from '@phosphor-icons/react';
import { Line, LineChart, ResponsiveContainer } from 'recharts';
import { formatCountdown } from '@/features/topic-test/utils/mockFormat';
import type { StudyTimeSummary } from '@/shared/types/Stats';
import {
    STUDY_TREND_STROKE,
    STUDY_TREND_TEXT,
    studyDeltaText,
    studyTrend,
} from '../utils/studyTrend';

/**
 * Mobile counterpart of StudyTimeStatCard. Keeps the today total, the 7-day
 * trend and the branch comparison, but in a compact block with an explicit
 * "Study time today" label so it is not confused with progress or accuracy.
 */
export function MobileStudySummary({
    studyTime,
}: {
    studyTime: StudyTimeSummary;
}) {
    const trend = studyTrend(
        studyTime.todaySeconds,
        studyTime.yesterdaySeconds
    );
    const peerVisible = studyTime.peerCount >= 10;
    const chartData = studyTime.week.map((entry) => ({
        day: entry.day,
        minutes: Math.round(entry.seconds / 60),
    }));

    return (
        <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
                    <Clock size={12} weight="bold" className="text-chart-2" />
                    Study time today
                </p>

                <p className="mt-0.5 text-lg leading-tight font-black text-card-foreground">
                    {formatCountdown(studyTime.todaySeconds)}
                </p>

                <p className={`text-[10px] ${STUDY_TREND_TEXT[trend]}`}>
                    {studyDeltaText(
                        studyTime.todaySeconds,
                        studyTime.yesterdaySeconds,
                        trend
                    )}
                </p>

                {peerVisible && (
                    <p className="text-[10px] text-muted-foreground">
                        Branch avg {formatCountdown(studyTime.peerTodayAvg)} ·
                        you are in the top{' '}
                        {Math.max(1, Math.round(100 - studyTime.percentile))}%
                    </p>
                )}
            </div>

            {chartData.length > 1 && (
                <div className="mt-1 shrink-0">
                    <div className="h-9 w-20">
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
                    <p className="text-center font-mono text-[9px] tracking-wider text-muted-foreground uppercase">
                        Last 7 days
                    </p>
                </div>
            )}
        </div>
    );
}
