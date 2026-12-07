import {
    ArrowClockwiseIcon,
    ArrowRightIcon,
    ArrowUpRightIcon,
    ChartLine,
    ClipboardTextIcon,
    ClockIcon,
    Compass,
    LightningIcon,
    Medal,
    PlayIcon,
    TrophyIcon,
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import type { TouchEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Line, LineChart, ResponsiveContainer } from 'recharts';
import { useAuthStore } from '@/app/stores/useAuthStore';
import { useStatsStore } from '@/app/stores/useStatsStore';
// UI Components
import Login from '@/features/auth/components/Login';
import AddToCalendarButton from '@/features/topic-test/components/mock/AddToCalendarButton';
import { useMockCatalog } from '@/features/topic-test/hooks/useMockCatalog';
import {
    formatCountdown,
    formatDateTime,
} from '@/features/topic-test/utils/mockFormat';
import {
    pickHeroMock,
    pickUpcomingMock,
} from '@/features/topic-test/utils/mockState';
import Branding from '@/shared/components/Branding';
import ModernLoader from '@/shared/components/ModernLoader';
import { Button } from '@/shared/components/ui/button';
// Hooks & Utilities
import { containerVariants, itemVariants } from '@/shared/utils/motionVariants';
import { ContinueSessionWidget } from '../components/ContinueSessionWidget';
import StatCard from '../components/StatCard';
import StreakMap from '../components/StreakMap';
import StudyPlan from '../components/StudyPlan';
import { StudyTimeStatCard } from '../components/StudyTimeStatCard';
import { WebNotificationToggle } from '../components/WebNotificationToggle';
import { slideAfterSwipe } from '../utils/heroSlides';
import { STUDY_TREND_STROKE, studyTrend } from '../utils/studyTrend';

const Dashboard = () => {
    const isLogin = useAuthStore((s) => s.user !== null && s.user.id !== '1');

    const loading = useAuthStore((s) => s.loading);
    const stats = useStatsStore((s) => s.stats);
    const statsLoading = useStatsStore((s) => s.loading);
    const user = useAuthStore((s) => s.user);

    const navigate = useNavigate();
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    // A resumable / live / <24h mock pins the hero. Any other scheduled mock
    // still appears as a normal rotating slide alongside Overview and promo.
    // The catalog ticks once a second, so countdowns stay accurate.
    const { mocks: mockCatalog } = useMockCatalog();
    const pinnedMock = useMemo(() => pickHeroMock(mockCatalog), [mockCatalog]);
    const pinnedMockId = pinnedMock?.mockId ?? null;
    const featuredMock = useMemo(
        () => pinnedMock ?? pickUpcomingMock(mockCatalog),
        [pinnedMock, mockCatalog]
    );
    const featuredMockId = featuredMock?.mockId ?? null;
    const slideCount = featuredMockId ? 3 : 2;

    const mobileTrend = studyTrend(
        stats.studyTime.todaySeconds,
        stats.studyTime.yesterdaySeconds
    );
    const mobileSpark = stats.studyTime.week.map((entry) => ({
        day: entry.day,
        minutes: Math.round(entry.seconds / 60),
    }));

    const touchStart = useRef<{ x: number; y: number } | null>(null);
    const handleTouchStart = (e: TouchEvent) => {
        const touch = e.touches[0];
        if (touch) {
            touchStart.current = { x: touch.clientX, y: touch.clientY };
        }
    };
    const handleTouchEnd = (e: TouchEvent) => {
        const start = touchStart.current;
        touchStart.current = null;
        if (!start || pinnedMockId) return;
        const end = e.changedTouches[0];
        if (!end) return;
        const next = slideAfterSwipe(
            currentSlide,
            end.clientX - start.x,
            end.clientY - start.y,
            slideCount
        );
        if (next !== null) setCurrentSlide(next);
    };

    const prefersReducedMotion = useMemo(() => {
        if (typeof window === 'undefined') return false;
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }, []);

    // The mock slide disappears when there is no scheduled/pinned mock.
    // Reset to the greeting so a later rotation is valid.
    useEffect(() => {
        if (!featuredMockId) {
            setCurrentSlide((prev) => (prev === 2 ? 0 : prev));
        }
    }, [featuredMockId]);

    // Auto-advance every 5s. Pauses on hover, is skipped for reduced-motion
    // users, and stops only while a mock is pinned (<24h / live / resumable).
    // A far-future mock rotates in like the other slides.
    useEffect(() => {
        if (pinnedMockId || isPaused || prefersReducedMotion) return;
        const t = setTimeout(() => {
            setCurrentSlide((prev) => (prev + 1) % slideCount);
        }, 5000);
        return () => clearTimeout(t);
    }, [
        pinnedMockId,
        currentSlide,
        isPaused,
        prefersReducedMotion,
        slideCount,
    ]);

    useEffect(() => {
        useStatsStore.getState().updateStats();
    }, []);

    if (loading) {
        return (
            <div className="flex h-dvh w-full items-center justify-center bg-background">
                <ModernLoader />
            </div>
        );
    }

    if (!isLogin) {
        return (
            <div className="flex min-h-dvh w-full items-center justify-center bg-background">
                <div className="flex flex-1 items-center justify-center p-4">
                    <Login canClose={false} />
                </div>
            </div>
        );
    }

    const userProgress = stats?.progress || 0;
    const userAccuracy = stats?.accuracy || 0;

    // A pinned mock always renders as slide 2. Otherwise the featured mock
    // is just another slide in the rotation.
    const activeSlide = pinnedMockId ? 2 : currentSlide;
    const heroIsLive =
        featuredMock?.state === 'live' || featuredMock?.state === 'resumable';
    const heroIsResumable = featuredMock?.state === 'resumable';

    const handleHeroAction = () => {
        if (!featuredMock) return;

        if (heroIsResumable && featuredMock.sessionId) {
            navigate(`/mock-tests/attempt/${featuredMock.sessionId}`);
            return;
        }

        navigate(`/mock-tests/${featuredMock.mockId}`);
    };

    return (
        <div className="mx-auto min-h-dvh max-w-7xl space-y-8 px-4 pt-6 pb-32 select-none sm:px-8">
            <WebNotificationToggle />

            {/* HERO BENTO ROW */}
            <motion.div
                variants={containerVariants}
                initial="initial"
                animate="animate"
                className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12"
            >
                {/* ── Rotating Hero Card (Greeting ↔ Quest Mocks promo) ── */}
                <motion.div
                    variants={itemVariants}
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                    style={{ touchAction: 'pan-y' }}
                    className="relative grid grid-rows-1 overflow-hidden border border-border bg-card shadow-sm lg:col-span-12"
                >
                    {/* Slide indicators — top right. Hidden while a
                        mock is pinned: the hero stays on it. */}
                    {!pinnedMockId && (
                        <div className="absolute right-4 top-4 z-20 flex items-center gap-1.5">
                            {Array.from(
                                { length: slideCount },
                                (_, i) => i
                            ).map((i) => (
                                <button
                                    key={i}
                                    onClick={() => setCurrentSlide(i)}
                                    aria-label={`Go to slide ${i + 1}`}
                                    className={`h-1.5 transition-all ${
                                        activeSlide === i
                                            ? 'w-6 bg-sidebar-primary'
                                            : 'w-1.5 bg-muted-foreground/40 hover:bg-muted-foreground/70'
                                    }`}
                                />
                            ))}
                        </div>
                    )}

                    {/* ── Slide 0: Greeting ───────────────────────────────── */}
                    <motion.div
                        animate={{
                            opacity: activeSlide === 0 ? 1 : 0,
                            x: activeSlide === 0 ? 0 : -20,
                        }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        aria-hidden={activeSlide !== 0}
                        style={{
                            pointerEvents: activeSlide === 0 ? 'auto' : 'none',
                        }}
                        className="col-start-1 row-start-1 flex flex-col justify-between p-6 sm:p-8"
                    >
                        <div className="relative z-10 space-y-2">
                            <h1 className="font-['Sora',sans-serif] text-2xl font-extrabold tracking-tight text-card-foreground sm:text-4xl">
                                Welcome back,{' '}
                                <span className="text-sidebar-primary">
                                    {user?.name || 'Scholar'}
                                </span>
                            </h1>

                            <p className="max-w-xl text-sm leading-relaxed font-normal text-muted-foreground sm:text-base">
                                You've completed{' '}
                                <span className="font-semibold text-primary">
                                    {userProgress}%
                                </span>{' '}
                                of your target syllabus. Stay focused on your
                                weak areas today.
                            </p>
                        </div>

                        <div className="relative z-10 mt-4 flex flex-wrap gap-2 border-t border-border pt-4 sm:hidden">
                            <span className="inline-flex items-center gap-1.5 border border-chart-2/20 bg-chart-2/10 px-2 py-1 text-[10px] font-bold tracking-wider text-muted-foreground">
                                <ClockIcon size={12} className="text-chart-2" />
                                <strong className="text-foreground">
                                    Time Spent:{' '}
                                    {formatCountdown(
                                        stats.studyTime.todaySeconds
                                    )}
                                </strong>
                                {mobileSpark.length > 1 && (
                                    <div className="h-3 w-6 shrink-0">
                                        <ResponsiveContainer
                                            width="100%"
                                            height="100%"
                                        >
                                            <LineChart
                                                data={mobileSpark}
                                                margin={{
                                                    top: 1,
                                                    right: 1,
                                                    bottom: 1,
                                                    left: 1,
                                                }}
                                            >
                                                <Line
                                                    type="monotone"
                                                    dataKey="minutes"
                                                    stroke={
                                                        STUDY_TREND_STROKE[
                                                            mobileTrend
                                                        ]
                                                    }
                                                    strokeWidth={2}
                                                    dot={false}
                                                    isAnimationActive={false}
                                                />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}
                            </span>
                            <span className="inline-flex items-center gap-1.5 border border-primary/20 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-wider text-muted-foreground">
                                <ChartLine size={12} className="text-primary" />
                                <strong className="text-foreground">
                                    Progress: {userProgress}%
                                </strong>
                            </span>
                            <span className="inline-flex items-center gap-1.5 border border-chart-3/20 bg-chart-3/10 px-2 py-1 text-[10px] font-bold tracking-wider text-muted-foreground">
                                <Medal size={12} className="text-chart-3" />
                                <strong className="text-foreground">
                                    Accuracy: {userAccuracy}%
                                </strong>
                            </span>
                        </div>

                        <div className="relative z-10 mt-6 hidden grid-cols-1 gap-3 border-t border-border pt-6 sm:grid sm:grid-cols-3">
                            <StudyTimeStatCard studyTime={stats.studyTime} />
                            <StatCard
                                icon={ChartLine}
                                title="Overall Progress"
                                value={`${userProgress}%`}
                                iconColor="text-primary"
                                bgColor="bg-primary/10"
                            />
                            <StatCard
                                icon={Medal}
                                title="Accuracy Rate"
                                value={`${userAccuracy}%`}
                                iconColor="text-chart-3"
                                bgColor="bg-chart-3/10"
                            />
                        </div>
                    </motion.div>

                    {/* ── Slide 1: Quest Mocks promo ──────────────────────── */}
                    <motion.div
                        animate={{
                            opacity: activeSlide === 1 ? 1 : 0,
                            x: activeSlide === 1 ? 0 : 20,
                        }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        aria-hidden={activeSlide !== 1}
                        style={{
                            pointerEvents: activeSlide === 1 ? 'auto' : 'none',
                        }}
                        className="col-start-1 row-start-1 flex flex-col justify-between p-6 sm:p-8"
                    >
                        <div className="relative z-10 space-y-2">
                            <span className="inline-flex items-center gap-1.5 bg-sidebar-primary/10 px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-sidebar-primary uppercase">
                                <TrophyIcon size={12} weight="fill" />
                                New
                            </span>

                            <h1 className="font-['Sora',sans-serif] text-2xl font-extrabold tracking-tight text-card-foreground sm:text-4xl">
                                <span className="text-sidebar-primary">
                                    Quest{' '}
                                </span>
                                Mocks are live
                            </h1>

                            <p className="max-w-xl text-sm leading-relaxed font-normal text-muted-foreground sm:text-base">
                                Instant scores, leaderboards, and donor-tier
                                analysis the moment the window closes.
                            </p>
                        </div>

                        <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-6">
                            <Button
                                onClick={() =>
                                    navigate('/topic-test-generate?tab=mocks')
                                }
                                className="font-semibold rounded-none"
                            >
                                Explore
                                <ArrowRightIcon size={16} className="ml-1.5" />
                            </Button>
                            <Button
                                variant="ghost"
                                onClick={() => setCurrentSlide(0)}
                                className="hidden rounded-none font-medium text-muted-foreground hover:text-foreground sm:inline-flex"
                            >
                                Back to overview
                            </Button>
                        </div>
                    </motion.div>

                    {/* ── Slide 2: Pinned live / upcoming mock ────────────── */}
                    {featuredMock && (
                        <motion.div
                            animate={{
                                opacity: activeSlide === 2 ? 1 : 0,
                                x: activeSlide === 2 ? 0 : 20,
                            }}
                            transition={{ duration: 0.35, ease: 'easeOut' }}
                            aria-hidden={activeSlide !== 2}
                            style={{
                                pointerEvents:
                                    activeSlide === 2 ? 'auto' : 'none',
                            }}
                            className="col-start-1 row-start-1 flex flex-col justify-between p-6 sm:p-8"
                        >
                            <div className="relative z-10 space-y-2">
                                <span
                                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 font-mono text-xs font-bold tracking-wider uppercase ${
                                        heroIsLive
                                            ? 'bg-chart-2/10 text-chart-2'
                                            : 'bg-sidebar-primary/10 text-sidebar-primary'
                                    }`}
                                >
                                    {heroIsLive ? (
                                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-chart-2" />
                                    ) : (
                                        <ClockIcon size={12} weight="bold" />
                                    )}
                                    {heroIsResumable
                                        ? 'In progress'
                                        : heroIsLive
                                          ? 'Live now'
                                          : 'Upcoming mock'}
                                </span>

                                <h1 className="font-['Sora',sans-serif] text-2xl font-extrabold tracking-tight text-card-foreground sm:text-4xl">
                                    {featuredMock.label}
                                </h1>

                                <p className="max-w-xl text-sm leading-relaxed font-normal text-muted-foreground sm:text-base">
                                    {heroIsLive
                                        ? 'Window closes in '
                                        : 'Starts in '}
                                    <span className="inline-flex items-center gap-1 border border-primary/20 bg-primary/10 px-2 py-0.5 font-mono font-semibold text-primary">
                                        {heroIsLive ? (
                                            <PlayIcon size={10} weight="fill" />
                                        ) : (
                                            <ClockIcon size={10} />
                                        )}
                                        {formatCountdown(
                                            heroIsLive
                                                ? featuredMock.secondsUntilEnd
                                                : featuredMock.secondsUntilStart
                                        )}
                                    </span>
                                    <span className="hidden sm:inline">
                                        {' · '}
                                        {featuredMock.questionCount} questions ·{' '}
                                        {featuredMock.totalMarks} marks
                                    </span>
                                </p>

                                {(featuredMock.blurb ||
                                    featuredMock.announcement) && (
                                    <p className="hidden max-w-xl text-xs leading-relaxed text-muted-foreground sm:block sm:text-sm">
                                        {featuredMock.blurb ||
                                            featuredMock.announcement}
                                    </p>
                                )}

                                {featuredMock.state === 'upcoming' && (
                                    <p className="hidden font-mono text-xs text-muted-foreground sm:block">
                                        {formatDateTime(
                                            new Date(
                                                featuredMock.startsAt
                                            ).toISOString()
                                        )}
                                    </p>
                                )}
                            </div>

                            <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-6">
                                <Button
                                    onClick={handleHeroAction}
                                    className="font-semibold rounded-none"
                                >
                                    {heroIsResumable
                                        ? 'Resume attempt'
                                        : heroIsLive
                                          ? 'Enter mock'
                                          : 'View mock'}
                                    {heroIsLive ? (
                                        <PlayIcon
                                            size={16}
                                            className="ml-1.5"
                                            weight="fill"
                                        />
                                    ) : (
                                        <ArrowRightIcon
                                            size={16}
                                            className="ml-1.5"
                                        />
                                    )}
                                </Button>

                                <Button
                                    variant="ghost"
                                    onClick={() =>
                                        navigate(
                                            '/topic-test-generate?tab=mocks'
                                        )
                                    }
                                    className="hidden rounded-none font-medium text-muted-foreground hover:text-foreground sm:inline-flex"
                                >
                                    All mocks
                                </Button>

                                {featuredMock.state === 'upcoming' && (
                                    <div className="hidden sm:block">
                                        <AddToCalendarButton
                                            mock={featuredMock}
                                        />
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </motion.div>
            </motion.div>

            {/* SMART ACTIONS SECTION */}
            <section className="space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-muted-foreground uppercase">
                        <Compass size={14} weight="bold" />
                        <span>Smart Actions</span>
                    </h2>
                </div>

                <ContinueSessionWidget />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Mock Tests */}
                    <motion.div
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.99 }}
                        className="group relative flex cursor-pointer items-center justify-between overflow-hidden border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md"
                        onClick={() =>
                            navigate('/topic-test-generate?tab=mocks')
                        }
                    >
                        {/* New Badge */}
                        <span className="absolute right-0 top-0 bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-foreground">
                            New
                        </span>

                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 items-center justify-center bg-chart-2/10 text-chart-2 transition-transform group-hover:scale-105">
                                <ClipboardTextIcon size={24} weight="bold" />
                            </div>

                            <div>
                                <h3 className="font-['Sora',sans-serif] text-base font-bold text-card-foreground">
                                    Mock Tests
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    Experience actual exam setting.
                                </p>
                            </div>
                        </div>

                        <ArrowUpRightIcon />
                    </motion.div>

                    {/* Topic Test */}
                    <motion.div
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.99 }}
                        className="group relative flex cursor-pointer items-center justify-between overflow-hidden border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md"
                        onClick={() => navigate('/topic-test')}
                    >
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 items-center justify-center bg-primary/10 text-primary transition-transform group-hover:scale-105">
                                <LightningIcon size={24} weight="bold" />
                            </div>

                            <div>
                                <h3 className="font-['Sora',sans-serif] text-base font-bold text-card-foreground">
                                    Custom Test
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    Design your own tests with your own flavor.
                                </p>
                            </div>
                        </div>

                        <ArrowUpRightIcon />
                    </motion.div>

                    {/* Smart Revision */}
                    <motion.div
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.99 }}
                        className="group relative flex cursor-pointer items-center justify-between overflow-hidden border border-border bg-card p-5 shadow-sm transition-all duration-200 hover:border-primary/40 hover:shadow-md"
                        onClick={() => navigate('/revision')}
                    >
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 items-center justify-center bg-chart-3/10 text-chart-3 transition-transform group-hover:scale-105">
                                <ArrowClockwiseIcon size={24} weight="bold" />
                            </div>

                            <div>
                                <h3 className="font-['Sora',sans-serif] text-base font-bold text-card-foreground">
                                    Smart Revision
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                    Practice your weak areas, very important.
                                </p>
                            </div>
                        </div>

                        <ArrowUpRightIcon />
                    </motion.div>
                </div>
            </section>

            {/* STUDY PLAN SECTION */}
            <section className="space-y-3">
                <h2 className="font-mono text-xs font-bold tracking-wider text-muted-foreground uppercase">
                    Target Study Roadmap
                </h2>

                <StudyPlan />
            </section>

            {/* STREAK MAP SECTION */}
            {!statsLoading && stats?.heatmapData && (
                <section className="space-y-3">
                    <h2 className="font-mono text-xs font-bold tracking-wider text-muted-foreground uppercase">
                        Consistency & Activity Heatmap
                    </h2>

                    <StreakMap stats={stats} />
                </section>
            )}

            {/* Branding Footer */}
            <Branding className="w-full opacity-60 transition-opacity hover:opacity-100" />
        </div>
    );
};

export default Dashboard;
