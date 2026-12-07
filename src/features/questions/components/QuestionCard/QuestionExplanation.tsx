import { AnimatePresence, motion } from 'framer-motion';
import React, { lazy, Suspense, useState } from 'react';
import ModernLoader from '@/shared/components/ModernLoader';
import type { Question, RevisionQuestion } from '@/shared/types/storage';
import { parseYouTubeVideoId } from '../../utils/youtube';
import { VideoSolution } from './VideoSolution';

const MathRenderer = lazy(() => import('../Renderers/MathRenderer'));

interface QuestionExplanationProps {
    question: RevisionQuestion | Question;
}

const QuestionExplanation: React.FC<QuestionExplanationProps> = ({
    question,
}) => {
    const textToRender = question.answer_text;
    const hasVideo = Boolean(parseYouTubeVideoId(question.explanation));
    const [tab, setTab] = useState<'text' | 'video'>(
        textToRender ? 'text' : 'video'
    );

    return (
        <div className="my-4 overflow-hidden border-l-4 border-primary bg-primary/5 p-3 pl-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xl font-semibold text-primary">
                    Explanation
                </h4>
                <div className="flex items-center gap-1 border border-border bg-card/60 p-0.5 text-[10px] font-bold uppercase tracking-wider">
                    <button
                        type="button"
                        onClick={() => setTab('text')}
                        className={`px-2 py-1 ${tab === 'text' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                        Text
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('video')}
                        className={`flex items-center gap-1 px-2 py-1 ${tab === 'video' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                    >
                        Video
                        <span className="text-[8px] font-black text-chart-1">
                            NEW
                        </span>
                    </button>
                </div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
                <motion.div
                    key={tab}
                    initial={{ opacity: 0, x: tab === 'video' ? 24 : -24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: tab === 'video' ? -24 : 24 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                >
                    {tab === 'video' ? (
                        <VideoSolution question={question} />
                    ) : textToRender ? (
                        <>
                            <p className="mb-4 text-sm text-destructive/80 italic">
                                This is AI-generated and may contain errors. If
                                it seems incorrect or unclear, please report it.
                                You can look at GO explanation too.
                            </p>
                            <div className="text-sm leading-relaxed text-foreground">
                                <Suspense fallback={<ModernLoader />}>
                                    <MathRenderer text={textToRender} />
                                </Suspense>
                            </div>
                        </>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            No written explanation yet. Check the Video tab or
                            suggest one.
                        </p>
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    );
};

export default QuestionExplanation;
