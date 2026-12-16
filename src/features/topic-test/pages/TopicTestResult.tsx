import {
    ArrowLeftIcon,
    ArrowRight,
    FlagIcon,
    House,
    PackageIcon,
    Target,
    Timer,
    Trophy,
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import PageHeader from '@/shared/components/PageHeader';
import { Button } from '@/shared/components/ui/button';
import type { Attempt, TestSession } from '@/shared/types/storage';
import { formatTime } from '@/shared/utils/helper';
import { containerVariants, itemVariants } from '@/shared/utils/motionVariants';
import { AttemptCountsStrip } from '../components/AttemptCountsStrip';
import { PyqLeaderboardSection } from '../components/pyq/PyqLeaderboardSection';
import TestAnalysisBody from '../components/test-result/TestAnalysisBody';
import type { FullAttempt } from '../types/testTypes';
import { effectiveAttemptSeconds } from '../utils/mockFormat';

type OutletContext = {
    session: TestSession;
    attempts: Attempt[];
};

const StatCard = ({
    label,
    value,
    subValue,
    icon: Icon,
}: {
    label: string;
    value: string | number;
    subValue?: string;
    icon: React.ComponentType<{
        size?: number;
        weight?: string;
        className?: string;
    }>;
}) => (
    <div className="bg-card border border-border p-5 shadow-sm flex items-start justify-between">
        <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                {label}
            </p>
            <h3 className="text-2xl font-bold text-foreground">{value}</h3>
            {subValue && (
                <p className="text-xs text-muted-foreground/70 mt-1">
                    {subValue}
                </p>
            )}
        </div>
        <Icon size={22} weight="duotone" className="text-chart-1" />
    </div>
);

export default function TopicTestResult() {
    const { testId } = useParams<{ testId: string }>();
    const navigate = useNavigate();
    const { session, attempts } = useOutletContext<OutletContext>();

    const orderedAttempts = useMemo(
        () =>
            [...attempts].sort(
                (a, b) => (a.attempt_order ?? 0) - (b.attempt_order ?? 0)
            ),
        [attempts]
    );

    // PYQ sessions carry a stable paper id; custom topic tests do not.
    const pyqPaperId =
        session.paper_id && !session.paper_id.startsWith('mock-')
            ? session.paper_id
            : null;

    const questionSeconds = attempts.reduce(
        (sum, a) => sum + (a.time_spent_seconds ?? 0),
        0
    );
    const timeTaken = effectiveAttemptSeconds(
        session.started_at,
        session.completed_at,
        questionSeconds,
        session.mock_duration_seconds ?? 0
    );

    return (
        <div className="max-w-7xl mx-auto pb-20">
            <div className="p-6">
                <motion.button
                    whileHover={{ x: -4 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => navigate('/topic-test')}
                    className="mb-2 group inline-flex items-center gap-2 border border-border bg-card/60 px-3.5 py-2 font-grotesk text-xs font-bold text-foreground shadow-sm backdrop-blur-md transition-colors hover:border-chart-1/30 hover:text-chart-1"
                >
                    <ArrowLeftIcon
                        size={16}
                        className="transition-transform group-hover:-translate-x-0.5"
                    />
                    <span>Back to Hub</span>
                </motion.button>

                <PageHeader
                    primaryTitle="Custom Test"
                    secondaryTitle="Performance Report"
                    caption={
                        session?.topics?.length
                            ? `${session.topics.slice(0, 10).join(', ')}${
                                  session.topics.length > 10 ? '...' : ''
                              }`
                            : 'Custom Test'
                    }
                />
            </div>

            <motion.main
                className="max-w-7xl mx-auto px-6 space-y-12"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
            >
                <motion.div
                    variants={itemVariants}
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                >
                    <StatCard
                        label="Score"
                        value={`${session.score?.toFixed(1)}/${session.total_marks}`}
                        icon={Trophy}
                    />
                    <StatCard
                        label="Accuracy"
                        value={`${session.accuracy?.toFixed(1)}%`}
                        icon={Target}
                    />
                    <StatCard
                        label="Time Taken"
                        value={formatTime(timeTaken)}
                        icon={Timer}
                    />
                </motion.div>

                <motion.div variants={itemVariants}>
                    <AttemptCountsStrip
                        attempted={session.attempted_count ?? 0}
                        correct={session.correct_count ?? 0}
                        incorrect={
                            (session.attempted_count ?? 0) -
                            (session.correct_count ?? 0)
                        }
                        skipped={Math.max(
                            0,
                            attempts.length - (session.attempted_count ?? 0)
                        )}
                        timeTaken={timeTaken}
                    />
                </motion.div>

                <motion.div variants={itemVariants}>
                    <div className="flex items-center gap-2 mb-4">
                        <PackageIcon size={20} />
                        <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                            Questions
                        </h2>
                    </div>
                    <div className="grid grid-cols-5 sm:grid-cols-10 lg:grid-cols-13 gap-2">
                        {orderedAttempts.map((attempt, index) => {
                            const isCorrect =
                                attempt.status === 'answered' &&
                                attempt.is_correct === true;
                            const isWrong =
                                attempt.status === 'answered' &&
                                attempt.is_correct === false;
                            const styles = isCorrect
                                ? 'bg-chart-2/10 text-chart-2 border-chart-2/30'
                                : isWrong
                                  ? 'bg-destructive/10 text-destructive border-destructive/30'
                                  : 'bg-muted text-muted-foreground border-border';

                            return (
                                <button
                                    key={attempt.question_id}
                                    onClick={() =>
                                        navigate(
                                            `/topic-test-review/${testId}/${index}`
                                        )
                                    }
                                    className={`relative flex h-10 items-center justify-center border text-xs font-black transition-colors hover:opacity-80 ${styles}`}
                                    title={`Question ${index + 1}`}
                                >
                                    {index + 1}
                                    {attempt.marked_for_review && (
                                        <FlagIcon
                                            size={8}
                                            weight="fill"
                                            className="absolute -top-1 -right-1 text-chart-6"
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </motion.div>

                <motion.div variants={itemVariants}>
                    <TestAnalysisBody
                        attempts={attempts as FullAttempt[]}
                        testId={testId!}
                    />
                </motion.div>

                {pyqPaperId && (
                    <motion.div variants={itemVariants}>
                        <PyqLeaderboardSection paperId={pyqPaperId} />
                    </motion.div>
                )}

                <motion.div
                    variants={itemVariants}
                    className="flex justify-center gap-4 pt-8"
                >
                    <Button
                        className="rounded-none"
                        variant="outline"
                        onClick={() => navigate('/topic-test')}
                    >
                        <House size={20} className="mr-2" /> Back to TestHub
                    </Button>
                    <Button
                        className="rounded-none"
                        onClick={() =>
                            navigate(`/topic-test-review/${testId}/0`)
                        }
                    >
                        Review Solutions{' '}
                        <ArrowRight size={20} className="ml-2" />
                    </Button>
                </motion.div>
            </motion.main>
        </div>
    );
}
