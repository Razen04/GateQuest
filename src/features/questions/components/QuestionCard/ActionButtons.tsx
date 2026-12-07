import {
    ArrowLeft,
    ArrowRight,
    ChatCircle,
    Eye,
    Flag,
} from '@phosphor-icons/react';
import { Button } from '@/shared/components/ui/button.tsx';
import { getPrimaryQuestionAction } from '../../utils/primaryAction';

type ActionButtonsProps = {
    isFirstQuestion: boolean;
    isLastQuestion: boolean;
    handleNext: () => void;
    handlePrevious: () => void;
    showAnswer: boolean;
    handleShowAnswer?: (() => void) | undefined;
    handleSubmit?: (() => void) | undefined;
    handleExplainationClick: () => void;
    isCompatible: boolean | undefined;
    hasSelection: boolean;
};

const ActionButtons = ({
    isFirstQuestion,
    isLastQuestion,
    handleNext,
    handlePrevious,
    showAnswer,
    handleShowAnswer,
    handleSubmit,
    handleExplainationClick,
    isCompatible,
    hasSelection,
}: ActionButtonsProps) => {
    const primary = getPrimaryQuestionAction({
        showAnswer,
        canSubmit: Boolean(handleSubmit),
        canShowAnswer: Boolean(handleShowAnswer),
        hasSelection,
    });

    const primaryConfig = {
        check: {
            label: 'Check',
            icon: Eye,
            className:
                'bg-primary/10 text-primary enabled:hover:bg-primary/20 enabled:active:bg-primary/25',
            onClick: () => handleSubmit?.(),
            disabled: !isCompatible || !hasSelection,
        },
        'show-answer': {
            label: 'Answer',
            icon: Flag,
            className:
                'bg-chart-2/10 text-chart-2 enabled:hover:bg-chart-2/20 enabled:active:bg-chart-2/25',
            onClick: () => handleShowAnswer?.(),
            disabled: !isCompatible,
        },
        explanation: {
            label: 'Explain',
            icon: ChatCircle,
            className:
                'bg-chart-5/10 text-chart-5 enabled:hover:bg-chart-5/20 enabled:active:bg-chart-5/25',
            onClick: handleExplainationClick,
            disabled: false,
        },
    }[primary];
    const PrimaryIcon = primaryConfig.icon;

    return (
        <div className="fixed bottom-0 left-0 z-30 flex w-full flex-row items-center justify-between gap-1 border-t border-border bg-card py-2 sm:static">
            {/* Previous */}
            <Button
                className="flex flex-1 items-center justify-center rounded-none bg-secondary text-base font-semibold text-secondary-foreground focus:outline-none focus:ring-2 focus:ring-ring active:scale-95 enabled:hover:bg-secondary/80 enabled:active:bg-secondary/70 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-60"
                onClick={handlePrevious}
                disabled={isFirstQuestion}
                title="Previous"
            >
                <ArrowLeft className="inline text-lg" />
                <span className="ml-2 hidden md:inline">
                    Previous <span className="font-mono">[Q/←]</span>
                </span>
            </Button>

            {/* Desktop actions — each flex-1 in the same row as prev/next */}
            {!showAnswer && handleSubmit && handleShowAnswer ? (
                <>
                    <Button
                        className="hidden flex-1 items-center justify-center rounded-none bg-primary/10 px-2 py-3 text-base font-semibold text-primary focus:outline-none focus:ring-2 focus:ring-ring active:scale-95 enabled:hover:bg-primary/20 enabled:active:bg-primary/25 disabled:cursor-not-allowed disabled:opacity-50 sm:flex"
                        onClick={() => handleSubmit()}
                        title="Submit"
                        disabled={!isCompatible || !hasSelection}
                    >
                        <Eye className="inline text-lg" />
                        <span className="ml-2 hidden md:inline">
                            Submit
                            {hasSelection && (
                                <span className="font-mono"> [⎵/↵]</span>
                            )}
                        </span>
                    </Button>
                    <Button
                        className="hidden flex-1 items-center justify-center rounded-none bg-chart-2/10 px-2 py-3 text-base font-semibold text-chart-2 focus:outline-none focus:ring-2 focus:ring-ring active:scale-95 enabled:hover:bg-chart-2/20 enabled:active:bg-chart-2/25 disabled:cursor-not-allowed disabled:opacity-50 sm:flex"
                        onClick={() => handleShowAnswer()}
                        title="Show Answer"
                        disabled={!isCompatible}
                    >
                        <Flag className="inline text-lg" />
                        <span className="ml-2 hidden md:inline">
                            Show Answer
                            {!hasSelection && (
                                <span className="font-mono"> [⎵/↵]</span>
                            )}
                        </span>
                    </Button>
                </>
            ) : (
                <Button
                    className="hidden flex-1 items-center justify-center rounded-none bg-chart-5/10 px-2 py-3 text-base font-semibold text-chart-5 focus:outline-none focus:ring-2 focus:ring-ring active:scale-95 enabled:hover:bg-chart-5/20 enabled:active:bg-chart-5/25 sm:flex"
                    onClick={() => handleExplainationClick()}
                    title="Show Explanation"
                >
                    <ChatCircle className="inline text-lg" />
                    <span className="ml-2 hidden md:inline">
                        Show Explanation <span className="font-mono">[/]</span>
                    </span>
                </Button>
            )}

            {/* Mobile single primary action */}
            <Button
                className={`flex flex-1 items-center justify-center gap-1 rounded-none px-2 py-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:hidden ${primaryConfig.className}`}
                onClick={primaryConfig.onClick}
                disabled={primaryConfig.disabled}
                title={primaryConfig.label}
            >
                <PrimaryIcon size={18} />
                {primaryConfig.label}
            </Button>

            {/* Next */}
            <Button
                className="flex flex-1 items-center justify-center rounded-none bg-secondary px-2 py-3 text-base font-semibold text-secondary-foreground focus:outline-none focus:ring-2 focus:ring-ring active:scale-95 enabled:hover:bg-secondary/80 enabled:active:bg-secondary/70 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-60"
                onClick={handleNext}
                disabled={isLastQuestion}
                title="Next"
            >
                <ArrowRight className="inline text-lg" />
                <span className="ml-2 hidden md:inline">
                    Next <span className="font-mono">[W/→]</span>
                </span>
            </Button>
        </div>
    );
};

export default ActionButtons;
