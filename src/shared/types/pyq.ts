export interface PyqPaper {
    id: string;
    label: string;
    exam: string;
    branch: string;
    year: number;
    shift: number | null;
    questionCount: number;
    marks: number;
    durationMinutes: number;
    isComplete: boolean;
    notes: string | null;
    optionalChoices?: string[]; // XL only
}

export interface PyqLeaderboardEntry {
    rank: number;
    user_id: string;
    username: string | null;
    name: string | null;
    avatar: string | null;
    tier: 0 | 1 | 2 | 3;
    score: number;
    time_seconds: number;
}

/** Return shape of `get_pyq_paper_leaderboard`. */
export interface PyqLeaderboardResponse {
    paper_label: string;
    top: PyqLeaderboardEntry[];
    my_rank: number | null;
    total_participants: number;
}
