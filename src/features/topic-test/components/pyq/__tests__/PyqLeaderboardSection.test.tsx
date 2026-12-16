import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PyqLeaderboardResponse } from '@/shared/types/pyq';
import { getPyqPaperLeaderboard } from '../../../api/topicTest';
import { PyqLeaderboardSection } from '../PyqLeaderboardSection';

vi.mock('@/app/stores/useAuthStore', () => ({
    useAuthStore: (sel: (s: { user: { id: string } | null }) => unknown) =>
        sel({ user: { id: 'user-1' } }),
}));

vi.mock('../../../api/topicTest', () => ({
    getPyqPaperLeaderboard: vi.fn(),
}));

const mockFetch = vi.mocked(getPyqPaperLeaderboard);

const response = (
    top: PyqLeaderboardResponse['top']
): PyqLeaderboardResponse => ({
    paper_label: 'GATE CS 2026 Set 1',
    top,
    my_rank: top.length ? 1 : null,
    total_participants: top.length,
});

const renderSection = () =>
    render(
        <MemoryRouter>
            <PyqLeaderboardSection paperId="gate-cs-2026-s1" />
        </MemoryRouter>
    );

describe('PyqLeaderboardSection', () => {
    beforeEach(() => {
        mockFetch.mockReset();
    });

    it('renders ranked participants and the caller rank', async () => {
        mockFetch.mockResolvedValue(
            response([
                {
                    rank: 1,
                    user_id: 'user-1',
                    username: 'topper',
                    name: 'Topper',
                    avatar: null,
                    tier: 0,
                    score: 82.5,
                    time_seconds: 5400,
                },
            ])
        );

        renderSection();

        expect(
            await screen.findByText(
                'GATE CS 2026 Set 1 · 1 participant · ranked by score, tiebreak by time'
            )
        ).toBeTruthy();
        expect(screen.getByText('Topper')).toBeTruthy();
        expect(screen.getByText('82.50')).toBeTruthy();
        expect(screen.getAllByText('#1').length).toBeGreaterThan(0);
        expect(screen.getByText('You')).toBeTruthy();
    });

    it('shows the empty state when nobody is ranked', async () => {
        mockFetch.mockResolvedValue(response([]));

        renderSection();

        expect(
            await screen.findByText('No ranked participants yet.')
        ).toBeTruthy();
    });
});
