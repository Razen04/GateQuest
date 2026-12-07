import { useState } from 'react';
import type { AIProvider } from '@/shared/types/Settings';
import type { Question } from '@/shared/types/storage';
import type { Database } from '@/shared/types/supabase';
import AskAIBanner from './AskAIBanner';
import QuestionExplanation from './QuestionExplanation';
import QuestionPeerStats from './QuestionPeerStats';
import ResultMessage from './ResultMessage';

type Tabs = 'result' | 'stats' | 'explanation' | 'ai';

const TAB_LABELS: Record<Tabs, string> = {
    result: 'Result',
    stats: 'Stats',
    explanation: 'Explanation',
    ai: 'Ask AI',
};

type MobileAnswerSectionsProps = {
    result: string;
    numericalAnswer: number | null;
    question: Question;
    peerStats: {
        loading: boolean | undefined;
        message: string | null | undefined;
        data:
            | Database['public']['Tables']['question_peer_stats']['Row']
            | null
            | undefined;
    };
    aiProvider: AIProvider;
    onAskAI: (doubt?: string) => void;
};

export function MobileAnswerSections({
    result,
    numericalAnswer,
    question,
    peerStats,
    aiProvider,
    onAskAI,
}: MobileAnswerSectionsProps) {
    const [tab, setTab] = useState<Tabs>('result');

    return (
        <div className="space-y-3 sm:hidden">
            <div className="flex gap-1 border border-border bg-card/60 p-1 text-[11px] font-bold uppercase tracking-wider">
                {(Object.keys(TAB_LABELS) as Tabs[]).map((id) => (
                    <button
                        key={id}
                        type="button"
                        onClick={() => setTab(id)}
                        className={`flex-1 py-1.5 transition-colors ${
                            tab === id
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {TAB_LABELS[id]}
                    </button>
                ))}
            </div>

            {tab === 'result' && (
                <ResultMessage
                    result={result}
                    numericalAnswer={numericalAnswer}
                    showAnswer
                    currentQuestion={question}
                />
            )}
            {tab === 'stats' && <QuestionPeerStats {...peerStats} />}
            {tab === 'explanation' && (
                <QuestionExplanation question={question} />
            )}
            {tab === 'ai' && (
                <AskAIBanner provider={aiProvider} onClick={onAskAI} />
            )}
        </div>
    );
}
