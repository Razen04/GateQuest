import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ResolvedMock } from '@/shared/types/mock';
import MockTestCard from '../MockTestCard';

const openMock: ResolvedMock = {
    state: 'open',
    mockId: 'mock-cs-01',
    label: 'CS Mock 01',
    startsAt: 1,
    endsAt: 2,
    durationSeconds: 3600,
    questionCount: 65,
    totalMarks: 100,
    attemptMinTier: 0,
    postMinTier: 1,
    sessionId: null,
    sessionStatus: null,
    sessionScore: null,
    secondsUntilStart: null,
    secondsUntilEnd: null,
    timeAllowedSeconds: 3600,
    canAttempt: true,
    canReAttempt: false,
    canSeeAnalysis: false,
    isBeta: false,
    seriesNumber: null,
    blurb: null,
    announcement: null,
    activeTestId: null,
    activeTestLabel: null,
};

describe('MockTestCard', () => {
    it('offers both practice and leaderboard preview to a superuser on a closed, unattempted mock', () => {
        render(
            <MockTestCard
                mock={openMock}
                onSelect={vi.fn()}
                onPreview={vi.fn()}
                superuser
            />
        );
        expect(screen.getByText('Practice Attempt')).toBeTruthy();
        expect(screen.getByText('View Leaderboard')).toBeTruthy();
    });

    it('shows Practice Attempt for everyone else', () => {
        render(<MockTestCard mock={openMock} onSelect={vi.fn()} />);
        expect(screen.getByText('Practice Attempt')).toBeTruthy();
    });
});
