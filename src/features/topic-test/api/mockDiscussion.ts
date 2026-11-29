import { supabase } from '@/shared/utils/supabaseClient';

export type MockDiscussionPost = {
    id: number;
    parent_id: number | null;
    body: string;
    created_at: string;
    is_mine: boolean;
    author_name: string | null;
    author_username: string | null;
    author_avatar: string | null;
    author_tier: 0 | 1 | 2 | 3;
};

export type MockDiscussionResponse = {
    archived: boolean;
    posts: MockDiscussionPost[];
};

export async function getMockDiscussions(
    mockId: string,
    cursor: number | null = null,
    limit = 20
): Promise<MockDiscussionResponse> {
    const { data, error } = await supabase.rpc('get_mock_discussions', {
        p_mock_id: mockId,
        p_cursor: cursor,
        p_limit: limit,
    });
    if (error) throw error;
    return data as MockDiscussionResponse;
}

export async function postMockDiscussion(input: {
    mockId: string;
    parentId: number | null;
    body: string;
    userId: string;
}): Promise<number> {
    const { data, error } = await supabase
        .from('mock_discussions')
        .insert({
            mock_id: input.mockId,
            parent_id: input.parentId,
            user_id: input.userId,
            body: input.body,
        })
        .select('id')
        .single();
    if (error) throw error;
    return data.id as number;
}

export async function deleteMockDiscussion(id: number): Promise<void> {
    const { error } = await supabase
        .from('mock_discussions')
        .delete()
        .eq('id', id);
    if (error) throw error;
}

export const DISCUSSION_REPORT_REASONS = [
    'spam',
    'abuse',
    'slur',
    'answer_leak',
    'other',
] as const;

export type DiscussionReportReason = (typeof DISCUSSION_REPORT_REASONS)[number];

export async function reportMockDiscussion(
    id: number,
    reason: DiscussionReportReason
): Promise<void> {
    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('You must be signed in to report a comment.');
    const { error } = await supabase.from('discussion_reports').insert({
        discussion_id: id,
        reporter_id: user.id,
        reason,
    });
    if (error) throw error;
}
