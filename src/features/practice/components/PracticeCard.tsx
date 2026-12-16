import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useGoalStore } from '@/app/stores/useGoalStore';
import { useQuestionController } from '@/features/questions/api/useQuestionController';
import QuestionCard from '@/features/questions/components/QuestionCard/QuestionCard';
import ModernLoader from '@/shared/components/ModernLoader';
import ReportModal from '@/shared/components/ReportModal';
import { Button } from '@/shared/components/ui/button';
import useQuestions from '../hooks/useQuestions';
import { isRequestedQuestionMissing } from '../utils/questionAvailability';

const PracticeCard = () => {
    const { subject, qid } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const subjects = useGoalStore((s) => s.subjects);

    const subjectId = subjects.find((s) => s.slug === subject)?.id;

    const { questions: fetchedQuestions, isLoading: isQuestionsLoading } =
        useQuestions(subjectId);

    const passed = location.state?.questions;
    const questions =
        Array.isArray(passed) && passed.length ? passed : fetchedQuestions;

    const {
        currentQuestion,
        isLoading: isControllerLoading,
        cardProps,
        modalProps,
    } = useQuestionController({
        questions,
        mode: 'practice',
        subjectSlug: subject,
        qid,
    });

    // Tier-gated mock questions are intentionally absent from the normal
    // pool, so a shared /practice link must not fall back to another question.
    if (isRequestedQuestionMissing(qid, fetchedQuestions, isQuestionsLoading)) {
        return (
            <div className="flex h-screen flex-col items-center justify-center gap-3 px-4 text-center">
                <h1 className="text-xl font-bold text-foreground">
                    Question unavailable
                </h1>
                <p className="max-w-sm text-sm text-muted-foreground">
                    This question isn't part of the normal practice flow. Quest
                    Mock questions are available through their live test or
                    practice-from-mock session.
                </p>
                <Button
                    variant="outline"
                    className="rounded-none"
                    onClick={() => navigate(`/practice/${subject ?? ''}`)}
                >
                    Back to questions
                </Button>
            </div>
        );
    }

    if (isQuestionsLoading || isControllerLoading || !currentQuestion) {
        return (
            <div className="flex items-center justify-center h-screen">
                <ModernLoader />
            </div>
        );
    }

    return (
        <>
            <QuestionCard {...cardProps} />

            <ReportModal {...modalProps} />
        </>
    );
};

export default PracticeCard;
