/**
 * @file AppRoutes.jsx
 * @description Main routing structure with optimized code-splitting.
 */

import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import PrivacyPolicy from '@/features/legal/PrivacyPolicy';
import TermsOfService from '@/features/legal/TermsOfService';
import { OnboardingFlow } from '@/features/onboarding/OnboardingFlow';
import ModernLoader from '@/shared/components/ModernLoader.js';
import { useAuthStore } from '../stores/useAuthStore';
import { RequireCompletedSetup, RequireOnboarding } from './Guards';

// Shell & Nested Routers (Lazy Loaded)
const Layout = lazy(() => import('@/app/layout/Layout.jsx'));
const SettingsRoutes = lazy(() => import('@/app/routes/SettingsRoutes'));

// Feature Pages (Lazy Loaded)
const LandingPage = lazy(
    () => import('@/features/landing/pages/LandingPage.tsx')
);
const Dashboard = lazy(
    () => import('@/features/dashboard/pages/DashboardPage')
);
const Practice = lazy(() => import('@/features/practice/pages/PracticePage'));
const PracticeList = lazy(
    () => import('@/features/practice/components/PracticeList')
);
const PracticeCard = lazy(
    () => import('@/features/practice/components/PracticeCard')
);
const About = lazy(() => import('@/features/about/pages/AboutPage'));
const DonationPage = lazy(
    () => import('@/features/donations/pages/DonationsPage')
);
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));
const SmartRevision = lazy(
    () => import('@/features/smart-revision/pages/SmartRevisionPage')
);
const SmartRevisionQuestionList = lazy(
    () =>
        import('@/features/smart-revision/components/SmartRevisionQuestionList')
);
const SmartRevisionQuestionCard = lazy(
    () =>
        import('@/features/smart-revision/components/SmartRevisionQuestionCard')
);
const TopicTest = lazy(() => import('@/features/topic-test/pages/TopicTest'));
const TopicTestGeneratePage = lazy(
    () =>
        import(
            '@/features/topic-test/components/topic-test-generator/TopicTestGenerate'
        )
);
const TopicTestLobby = lazy(
    () => import('@/features/topic-test/pages/TopicTestLobby')
);
const TopicTestSessionPage = lazy(
    () => import('@/features/topic-test/pages/TopicTestSession')
);
const TopicTestResult = lazy(
    () => import('@/features/topic-test/pages/TopicTestResult')
);
const TestSolutionView = lazy(
    () => import('@/features/topic-test/components/TestSolutionView')
);
const TestReviewLayout = lazy(
    () => import('@/features/topic-test/components/TestReviewLayout')
);
const MockTestAttempt = lazy(
    () => import('@/features/topic-test/pages/MockTestAttempt')
);
const MockTestLobby = lazy(
    () => import('@/features/topic-test/pages/MockTestLobby')
);
const MockTestResult = lazy(
    () => import('@/features/topic-test/pages/MockTestResult')
);
const MockTestLeaderboard = lazy(
    () => import('@/features/topic-test/pages/MockTestLeaderboard')
);

export default function AppRoutes() {
    const loading = useAuthStore((s) => s.loading);
    const isLogin = useAuthStore((s) => s.user !== null && s.user.id !== '1');

    if (loading) {
        return <ModernLoader />;
    }

    return (
        <Suspense fallback={<ModernLoader />}>
            <Routes>
                {/* Public / Landing Entry Point */}
                <Route
                    path="/"
                    element={
                        isLogin ? (
                            <Navigate to="/dashboard" replace />
                        ) : (
                            <LandingPage />
                        )
                    }
                />

                <Route
                    path="/onboarding"
                    element={
                        <RequireOnboarding>
                            <OnboardingFlow />
                        </RequireOnboarding>
                    }
                />

                {/* Authenticated Layout Wrapper */}
                <Route
                    path="/"
                    element={
                        <RequireCompletedSetup>
                            <Layout />
                        </RequireCompletedSetup>
                    }
                >
                    <Route path="dashboard" element={<Dashboard />} />

                    {/* Practice */}
                    <Route path="practice" element={<Practice />} />
                    <Route
                        path="practice/:subject"
                        element={<PracticeList />}
                    />
                    <Route
                        path="practice/:subject/:qid"
                        element={<PracticeCard />}
                    />

                    {/* Settings Sub-router */}
                    <Route path="settings/*" element={<SettingsRoutes />} />

                    {/* Miscellaneous */}
                    <Route path="about" element={<About landing={false} />} />
                    <Route path="donate" element={<DonationPage />} />

                    {/* Revision */}
                    <Route path="revision" element={<SmartRevision />} />
                    <Route
                        path="revision/:rid"
                        element={<SmartRevisionQuestionList />}
                    />
                    <Route
                        path="revision/:rid/:subject/:qid"
                        element={<SmartRevisionQuestionCard />}
                    />

                    {/* Topic Test */}
                    <Route path="topic-test" element={<TopicTest />} />
                    <Route
                        path="topic-test-generate"
                        element={<TopicTestGeneratePage />}
                    />
                    <Route
                        path="topic-test/:testId"
                        element={<TopicTestLobby />}
                    />
                    <Route
                        path="topic-test/:testId/attempt"
                        element={<TopicTestSessionPage />}
                    />

                    <Route element={<TestReviewLayout />}>
                        <Route
                            path="topic-test-result/:testId"
                            element={<TopicTestResult />}
                        />
                        <Route
                            path="topic-test-review/:testId/:questionIndex"
                            element={<TestSolutionView />}
                        />
                    </Route>

                    {/* Mock Tests */}
                    <Route
                        path="mock-tests/attempt/:testId"
                        element={<MockTestAttempt />}
                    />
                    <Route
                        path="mock-tests/:mockId"
                        element={<MockTestLobby />}
                    />
                    <Route
                        path="mock-tests/result/preview/:mockId"
                        element={<MockTestResult />}
                    />
                    <Route
                        path="mock-tests/result/:testId"
                        element={<MockTestResult />}
                    />
                    <Route
                        path="mock-tests/:mockId/leaderboard"
                        element={<MockTestLeaderboard />}
                    />

                    <Route
                        path="/privacy"
                        element={
                            <Suspense fallback={<ModernLoader />}>
                                <PrivacyPolicy />
                            </Suspense>
                        }
                    />
                    <Route
                        path="/terms"
                        element={
                            <Suspense fallback={<ModernLoader />}>
                                <TermsOfService />
                            </Suspense>
                        }
                    />

                    <Route path="/u/:username" element={<ProfilePage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Routes>
        </Suspense>
    );
}
