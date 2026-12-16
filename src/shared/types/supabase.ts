export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[];

export type Database = {
    graphql_public: {
        Tables: {
            [_ in never]: never;
        };
        Views: {
            [_ in never]: never;
        };
        Functions: {
            graphql: {
                Args: {
                    extensions?: Json;
                    operationName?: string;
                    query?: string;
                    variables?: Json;
                };
                Returns: Json;
            };
        };
        Enums: {
            [_ in never]: never;
        };
        CompositeTypes: {
            [_ in never]: never;
        };
    };
    public: {
        Tables: {
            branch_exams: {
                Row: {
                    branch_id: string;
                    exam_id: string;
                };
                ComputedFields: never;
                Insert: {
                    branch_id: string;
                    exam_id: string;
                };
                Update: {
                    branch_id?: string;
                    exam_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'branch_exams_branch_id_fkey';
                        columns: ['branch_id'];
                        isOneToOne: false;
                        referencedRelation: 'branches';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'branch_exams_exam_id_fkey';
                        columns: ['exam_id'];
                        isOneToOne: false;
                        referencedRelation: 'exams';
                        referencedColumns: ['id'];
                    },
                ];
            };
            branch_subjects: {
                Row: {
                    branch_id: string;
                    subject_id: string;
                };
                ComputedFields: never;
                Insert: {
                    branch_id: string;
                    subject_id: string;
                };
                Update: {
                    branch_id?: string;
                    subject_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'branch_subjects_branch_id_fkey';
                        columns: ['branch_id'];
                        isOneToOne: false;
                        referencedRelation: 'branches';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'branch_subjects_subject_id_fkey';
                        columns: ['subject_id'];
                        isOneToOne: false;
                        referencedRelation: 'subjects';
                        referencedColumns: ['id'];
                    },
                ];
            };
            branches: {
                Row: {
                    id: string;
                    name: string;
                };
                ComputedFields: never;
                Insert: {
                    id: string;
                    name: string;
                };
                Update: {
                    id?: string;
                    name?: string;
                };
                Relationships: [];
            };
            donations: {
                Row: {
                    actual_amount: number | null;
                    alerted_at: string | null;
                    anonymous: boolean | null;
                    created_at: string | null;
                    id: string;
                    message: string | null;
                    suggested_amount: number | null;
                    user_id: string | null;
                    utr: string;
                    verified: boolean | null;
                    verified_at: string | null;
                    verified_by: string | null;
                };
                ComputedFields: never;
                Insert: {
                    actual_amount?: number | null;
                    alerted_at?: string | null;
                    anonymous?: boolean | null;
                    created_at?: string | null;
                    id?: string;
                    message?: string | null;
                    suggested_amount?: number | null;
                    user_id?: string | null;
                    utr: string;
                    verified?: boolean | null;
                    verified_at?: string | null;
                    verified_by?: string | null;
                };
                Update: {
                    actual_amount?: number | null;
                    alerted_at?: string | null;
                    anonymous?: boolean | null;
                    created_at?: string | null;
                    id?: string;
                    message?: string | null;
                    suggested_amount?: number | null;
                    user_id?: string | null;
                    utr?: string;
                    verified?: boolean | null;
                    verified_at?: string | null;
                    verified_by?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'donations_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    },
                ];
            };
            exams: {
                Row: {
                    id: string;
                    name: string;
                    short_name: string;
                };
                ComputedFields: never;
                Insert: {
                    id: string;
                    name: string;
                    short_name: string;
                };
                Update: {
                    id?: string;
                    name?: string;
                    short_name?: string;
                };
                Relationships: [];
            };
            exams_subjects: {
                Row: {
                    exams_id: string;
                    subject_id: string;
                };
                ComputedFields: never;
                Insert: {
                    exams_id: string;
                    subject_id: string;
                };
                Update: {
                    exams_id?: string;
                    subject_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'exams_subjects_exams_id_fkey';
                        columns: ['exams_id'];
                        isOneToOne: false;
                        referencedRelation: 'exams';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'exams_subjects_subject_id_fkey';
                        columns: ['subject_id'];
                        isOneToOne: false;
                        referencedRelation: 'subjects';
                        referencedColumns: ['id'];
                    },
                ];
            };
            discussion_reports: {
                Row: {
                    created_at: string;
                    discussion_id: number;
                    id: number;
                    reason: string;
                    reporter_id: string | null;
                };
                ComputedFields: never;
                Insert: {
                    created_at?: string;
                    discussion_id: number;
                    id?: number;
                    reason: string;
                    reporter_id?: string | null;
                };
                Update: {
                    created_at?: string;
                    discussion_id?: number;
                    id?: number;
                    reason?: string;
                    reporter_id?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'discussion_reports_discussion_id_fkey';
                        columns: ['discussion_id'];
                        isOneToOne: false;
                        referencedRelation: 'mock_discussions';
                        referencedColumns: ['id'];
                    },
                ];
            };
            mock_discussions: {
                Row: {
                    body: string;
                    created_at: string;
                    deleted_at: string | null;
                    hidden_at: string | null;
                    hidden_reason: string | null;
                    id: number;
                    mock_id: string;
                    parent_id: number | null;
                    reviewed_at: string | null;
                    updated_at: string;
                    user_id: string | null;
                };
                ComputedFields: never;
                Insert: {
                    body: string;
                    created_at?: string;
                    deleted_at?: string | null;
                    hidden_at?: string | null;
                    hidden_reason?: string | null;
                    id?: number;
                    mock_id: string;
                    parent_id?: number | null;
                    reviewed_at?: string | null;
                    updated_at?: string;
                    user_id?: string | null;
                };
                Update: {
                    body?: string;
                    created_at?: string;
                    deleted_at?: string | null;
                    hidden_at?: string | null;
                    hidden_reason?: string | null;
                    id?: number;
                    mock_id?: string;
                    parent_id?: number | null;
                    reviewed_at?: string | null;
                    updated_at?: string;
                    user_id?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'mock_discussions_parent_id_fkey';
                        columns: ['parent_id'];
                        isOneToOne: false;
                        referencedRelation: 'mock_discussions';
                        referencedColumns: ['id'];
                    },
                ];
            };
            mock_questions: {
                Row: {
                    mock_id: string;
                    position: number;
                    question_id: string;
                };
                ComputedFields: never;
                Insert: {
                    mock_id: string;
                    position: number;
                    question_id: string;
                };
                Update: {
                    mock_id?: string;
                    position?: number;
                    question_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'mock_questions_mock_id_fkey';
                        columns: ['mock_id'];
                        isOneToOne: false;
                        referencedRelation: 'mocks';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'mock_questions_question_id_fkey';
                        columns: ['question_id'];
                        isOneToOne: false;
                        referencedRelation: 'questions';
                        referencedColumns: ['id'];
                    },
                ];
            };
            mocks: {
                Row: {
                    announcement: string | null;
                    attempt_min_tier: number;
                    blurb: string | null;
                    branch: string;
                    created_at: string;
                    duration_seconds: number;
                    id: string;
                    label: string;
                    peer_stats_refreshed_at: string | null;
                    post_min_tier: number;
                    schedule_notified_at: string | null;
                    series_number: number | null;
                    start_reminder_sent_at: string | null;
                    starts_at: string;
                    status: string;
                    updated_at: string;
                };
                ComputedFields: never;
                Insert: {
                    announcement?: string | null;
                    attempt_min_tier?: number;
                    blurb?: string | null;
                    branch: string;
                    created_at?: string;
                    duration_seconds: number;
                    id: string;
                    label: string;
                    peer_stats_refreshed_at?: string | null;
                    post_min_tier?: number;
                    schedule_notified_at?: string | null;
                    series_number?: number | null;
                    start_reminder_sent_at?: string | null;
                    starts_at: string;
                    status?: string;
                    updated_at?: string;
                };
                Update: {
                    announcement?: string | null;
                    attempt_min_tier?: number;
                    blurb?: string | null;
                    branch?: string;
                    created_at?: string;
                    duration_seconds?: number;
                    id?: string;
                    label?: string;
                    peer_stats_refreshed_at?: string | null;
                    post_min_tier?: number;
                    schedule_notified_at?: string | null;
                    series_number?: number | null;
                    start_reminder_sent_at?: string | null;
                    starts_at?: string;
                    status?: string;
                    updated_at?: string;
                };
                Relationships: [];
            };
            notification_reads: {
                Row: {
                    notification_id: string;
                    read_at: string;
                    user_id: string;
                };
                ComputedFields: never;
                Insert: {
                    notification_id: string;
                    read_at?: string;
                    user_id: string;
                };
                Update: {
                    notification_id?: string;
                    read_at?: string;
                    user_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'notification_reads_notification_id_fkey';
                        columns: ['notification_id'];
                        isOneToOne: false;
                        referencedRelation: 'notifications';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'notification_reads_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    },
                ];
            };
            notifications: {
                Row: {
                    active: boolean | null;
                    audience_ids: string[] | null;
                    created_at: string;
                    dispatched_at: string | null;
                    id: string;
                    link: string | null;
                    message: string | null;
                    target: NonNullable<Json>;
                    title: string | null;
                    type: string | null;
                };
                ComputedFields: never;
                Insert: {
                    active?: boolean | null;
                    audience_ids?: string[] | null;
                    created_at?: string;
                    dispatched_at?: string | null;
                    id?: string;
                    link?: string | null;
                    message?: string | null;
                    target?: NonNullable<Json>;
                    title?: string | null;
                    type?: string | null;
                };
                Update: {
                    active?: boolean | null;
                    audience_ids?: string[] | null;
                    created_at?: string;
                    dispatched_at?: string | null;
                    id?: string;
                    link?: string | null;
                    message?: string | null;
                    target?: NonNullable<Json>;
                    title?: string | null;
                    type?: string | null;
                };
                Relationships: [];
            };
            push_subscriptions: {
                Row: {
                    auth_key: string;
                    created_at: string | null;
                    endpoint: string;
                    id: string;
                    p256dh_key: string;
                    user_id: string | null;
                };
                ComputedFields: never;
                Insert: {
                    auth_key: string;
                    created_at?: string | null;
                    endpoint: string;
                    id?: string;
                    p256dh_key: string;
                    user_id?: string | null;
                };
                Update: {
                    auth_key?: string;
                    created_at?: string | null;
                    endpoint?: string;
                    id?: string;
                    p256dh_key?: string;
                    user_id?: string | null;
                };
                Relationships: [];
            };
            question_bookmarks: {
                Row: {
                    created_at: string;
                    notes: string | null;
                    question_id: string;
                    user_id: string;
                };
                ComputedFields: never;
                Insert: {
                    created_at?: string;
                    notes?: string | null;
                    question_id: string;
                    user_id: string;
                };
                Update: {
                    created_at?: string;
                    notes?: string | null;
                    question_id?: string;
                    user_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'fk_bookmarks_question';
                        columns: ['question_id'];
                        isOneToOne: false;
                        referencedRelation: 'questions';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'fk_bookmarks_user';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    },
                ];
            };
            question_peer_stats: {
                Row: {
                    avg_time_seconds: number | null;
                    correct_attempts: number;
                    option_distribution: Json | null;
                    question_id: string;
                    total_attempts: number;
                    updated_at: string;
                    wrong_attempts: number;
                };
                ComputedFields: never;
                Insert: {
                    avg_time_seconds?: number | null;
                    correct_attempts?: number;
                    option_distribution?: Json | null;
                    question_id: string;
                    total_attempts?: number;
                    updated_at?: string;
                    wrong_attempts?: number;
                };
                Update: {
                    avg_time_seconds?: number | null;
                    correct_attempts?: number;
                    option_distribution?: Json | null;
                    question_id?: string;
                    total_attempts?: number;
                    updated_at?: string;
                    wrong_attempts?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: 'question_peer_stats_question_id_fkey';
                        columns: ['question_id'];
                        isOneToOne: true;
                        referencedRelation: 'questions';
                        referencedColumns: ['id'];
                    },
                ];
            };
            question_reports: {
                Row: {
                    created_at: string | null;
                    id: string;
                    question_id: string | null;
                    report_text: string;
                    report_type: string | null;
                    status: string | null;
                    user_id: string;
                };
                ComputedFields: never;
                Insert: {
                    created_at?: string | null;
                    id?: string;
                    question_id?: string | null;
                    report_text: string;
                    report_type?: string | null;
                    status?: string | null;
                    user_id: string;
                };
                Update: {
                    created_at?: string | null;
                    id?: string;
                    question_id?: string | null;
                    report_text?: string;
                    report_type?: string | null;
                    status?: string | null;
                    user_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'question_reports_question_id_fkey';
                        columns: ['question_id'];
                        isOneToOne: false;
                        referencedRelation: 'questions';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'question_reports_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    },
                ];
            };
            video_feedback: {
                Row: {
                    created_at: string;
                    question_id: string;
                    updated_at: string;
                    user_id: string;
                    vote: number;
                };
                ComputedFields: never;
                Insert: {
                    created_at?: string;
                    question_id: string;
                    updated_at?: string;
                    user_id: string;
                    vote: number;
                };
                Update: {
                    created_at?: string;
                    question_id?: string;
                    updated_at?: string;
                    user_id?: string;
                    vote?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: 'video_feedback_question_id_fkey';
                        columns: ['question_id'];
                        isOneToOne: false;
                        referencedRelation: 'questions';
                        referencedColumns: ['id'];
                    },
                ];
            };
            questions: {
                Row: {
                    added_by: string | null;
                    answer_text: string | null;
                    correct_answer: NonNullable<Json>;
                    created_at: string | null;
                    difficulty: string | null;
                    explanation: string | null;
                    id: string;
                    marks: number | null;
                    metadata: Json | null;
                    options: string[] | null;
                    question: string;
                    question_number: number | null;
                    question_type: string;
                    source: string | null;
                    source_url: string | null;
                    subject: string;
                    subject_id: string | null;
                    tags: string[] | null;
                    topic: string | null;
                    updated_at: string | null;
                    verified: boolean | null;
                    year: number;
                };
                ComputedFields: never;
                Insert: {
                    added_by?: string | null;
                    answer_text?: string | null;
                    correct_answer: NonNullable<Json>;
                    created_at?: string | null;
                    difficulty?: string | null;
                    explanation?: string | null;
                    id?: string;
                    marks?: number | null;
                    metadata?: Json | null;
                    options?: string[] | null;
                    question: string;
                    question_number?: number | null;
                    question_type: string;
                    source?: string | null;
                    source_url?: string | null;
                    subject: string;
                    subject_id?: string | null;
                    tags?: string[] | null;
                    topic?: string | null;
                    updated_at?: string | null;
                    verified?: boolean | null;
                    year: number;
                };
                Update: {
                    added_by?: string | null;
                    answer_text?: string | null;
                    correct_answer?: NonNullable<Json>;
                    created_at?: string | null;
                    difficulty?: string | null;
                    explanation?: string | null;
                    id?: string;
                    marks?: number | null;
                    metadata?: Json | null;
                    options?: string[] | null;
                    question?: string;
                    question_number?: number | null;
                    question_type?: string;
                    source?: string | null;
                    source_url?: string | null;
                    subject?: string;
                    subject_id?: string | null;
                    tags?: string[] | null;
                    topic?: string | null;
                    updated_at?: string | null;
                    verified?: boolean | null;
                    year?: number;
                };
                Relationships: [
                    {
                        foreignKeyName: 'questions_subject_id_fkey';
                        columns: ['subject_id'];
                        isOneToOne: false;
                        referencedRelation: 'subjects';
                        referencedColumns: ['id'];
                    },
                ];
            };
            revision_set_questions: {
                Row: {
                    is_correct: boolean | null;
                    question_id: string;
                    set_id: string;
                    time_spent_seconds: number | null;
                };
                ComputedFields: never;
                Insert: {
                    is_correct?: boolean | null;
                    question_id: string;
                    set_id: string;
                    time_spent_seconds?: number | null;
                };
                Update: {
                    is_correct?: boolean | null;
                    question_id?: string;
                    set_id?: string;
                    time_spent_seconds?: number | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'revision_set_questions_question_id_fkey';
                        columns: ['question_id'];
                        isOneToOne: false;
                        referencedRelation: 'questions';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'revision_set_questions_set_id_fkey';
                        columns: ['set_id'];
                        isOneToOne: false;
                        referencedRelation: 'weekly_revision_set';
                        referencedColumns: ['id'];
                    },
                ];
            };
            subjects: {
                Row: {
                    category: string | null;
                    difficulty: string | null;
                    icon_name: string | null;
                    id: string;
                    is_universal: boolean;
                    name: string;
                    question_count: number | null;
                    slug: string;
                    theme_color: string | null;
                };
                ComputedFields: never;
                Insert: {
                    category?: string | null;
                    difficulty?: string | null;
                    icon_name?: string | null;
                    id?: string;
                    is_universal?: boolean;
                    name: string;
                    question_count?: number | null;
                    slug: string;
                    theme_color?: string | null;
                };
                Update: {
                    category?: string | null;
                    difficulty?: string | null;
                    icon_name?: string | null;
                    id?: string;
                    is_universal?: boolean;
                    name?: string;
                    question_count?: number | null;
                    slug?: string;
                    theme_color?: string | null;
                };
                Relationships: [];
            };
            topic_tests: {
                Row: {
                    accuracy: number | null;
                    attempted_count: number | null;
                    branch_id: string;
                    completed_at: string | null;
                    correct_count: number | null;
                    created_at: string | null;
                    id: string;
                    mock_duration_seconds: number | null;
                    mock_ends_at: string | null;
                    mock_label: string | null;
                    paper_id: string | null;
                    record_activity: boolean;
                    remaining_time_seconds: number;
                    score: number | null;
                    started_at: string | null;
                    status: string | null;
                    topics: string[] | null;
                    total_marks: number | null;
                    total_questions: number | null;
                    updated_at: string | null;
                    user_id: string;
                };
                ComputedFields: never;
                Insert: {
                    accuracy?: number | null;
                    attempted_count?: number | null;
                    branch_id: string;
                    completed_at?: string | null;
                    correct_count?: number | null;
                    created_at?: string | null;
                    id?: string;
                    mock_duration_seconds?: number | null;
                    mock_ends_at?: string | null;
                    mock_label?: string | null;
                    paper_id?: string | null;
                    record_activity?: boolean;
                    remaining_time_seconds: number;
                    score?: number | null;
                    started_at?: string | null;
                    status?: string | null;
                    topics?: string[] | null;
                    total_marks?: number | null;
                    total_questions?: number | null;
                    updated_at?: string | null;
                    user_id: string;
                };
                Update: {
                    accuracy?: number | null;
                    attempted_count?: number | null;
                    branch_id?: string;
                    completed_at?: string | null;
                    correct_count?: number | null;
                    created_at?: string | null;
                    id?: string;
                    mock_duration_seconds?: number | null;
                    mock_ends_at?: string | null;
                    mock_label?: string | null;
                    paper_id?: string | null;
                    record_activity?: boolean;
                    remaining_time_seconds?: number;
                    score?: number | null;
                    started_at?: string | null;
                    status?: string | null;
                    topics?: string[] | null;
                    total_marks?: number | null;
                    total_questions?: number | null;
                    updated_at?: string | null;
                    user_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'topic_tests_branch_id_fkey';
                        columns: ['branch_id'];
                        isOneToOne: false;
                        referencedRelation: 'branches';
                        referencedColumns: ['id'];
                    },
                ];
            };
            topic_tests_attempts: {
                Row: {
                    attempt_order: number;
                    is_correct: boolean | null;
                    marked_for_review: boolean | null;
                    question_id: string;
                    score: number | null;
                    session_id: string;
                    status: string | null;
                    time_spent_seconds: number | null;
                    user_answer: Json | null;
                };
                ComputedFields: never;
                Insert: {
                    attempt_order: number;
                    is_correct?: boolean | null;
                    marked_for_review?: boolean | null;
                    question_id: string;
                    score?: number | null;
                    session_id: string;
                    status?: string | null;
                    time_spent_seconds?: number | null;
                    user_answer?: Json | null;
                };
                Update: {
                    attempt_order?: number;
                    is_correct?: boolean | null;
                    marked_for_review?: boolean | null;
                    question_id?: string;
                    score?: number | null;
                    session_id?: string;
                    status?: string | null;
                    time_spent_seconds?: number | null;
                    user_answer?: Json | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'topic_tests_attempts_question_id_fkey';
                        columns: ['question_id'];
                        isOneToOne: false;
                        referencedRelation: 'questions';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'topic_tests_attempts_session_id_fkey';
                        columns: ['session_id'];
                        isOneToOne: false;
                        referencedRelation: 'topic_tests';
                        referencedColumns: ['id'];
                    },
                ];
            };
            user_goals: {
                Row: {
                    additional_subjects: string[] | null;
                    branch_id: string;
                    id: string;
                    is_active: boolean;
                    target_exams: Json | null;
                    user_id: string;
                };
                ComputedFields: never;
                Insert: {
                    additional_subjects?: string[] | null;
                    branch_id: string;
                    id?: string;
                    is_active?: boolean;
                    target_exams?: Json | null;
                    user_id: string;
                };
                Update: {
                    additional_subjects?: string[] | null;
                    branch_id?: string;
                    id?: string;
                    is_active?: boolean;
                    target_exams?: Json | null;
                    user_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'user_goals_branch_id_fkey';
                        columns: ['branch_id'];
                        isOneToOne: false;
                        referencedRelation: 'branches';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'user_goals_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    },
                ];
            };
            user_incorrect_queue: {
                Row: {
                    added_at: string | null;
                    box: number | null;
                    next_review_at: string | null;
                    question_id: string;
                    user_id: string;
                };
                ComputedFields: never;
                Insert: {
                    added_at?: string | null;
                    box?: number | null;
                    next_review_at?: string | null;
                    question_id: string;
                    user_id: string;
                };
                Update: {
                    added_at?: string | null;
                    box?: number | null;
                    next_review_at?: string | null;
                    question_id?: string;
                    user_id?: string;
                };
                Relationships: [
                    {
                        foreignKeyName: 'user_incorrect_queue_question_id_fkey';
                        columns: ['question_id'];
                        isOneToOne: false;
                        referencedRelation: 'questions';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'user_incorrect_queue_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    },
                ];
            };
            user_question_activity: {
                Row: {
                    attempt_number: number | null;
                    attempted_at: string | null;
                    branch_id: string;
                    id: string;
                    question_id: string | null;
                    selected_option_indices: number[] | null;
                    subject: string | null;
                    subject_id: string | null;
                    time_taken: number | null;
                    user_id: string | null;
                    user_version_number: number;
                    was_correct: boolean | null;
                };
                ComputedFields: never;
                Insert: {
                    attempt_number?: number | null;
                    attempted_at?: string | null;
                    branch_id: string;
                    id?: string;
                    question_id?: string | null;
                    selected_option_indices?: number[] | null;
                    subject?: string | null;
                    subject_id?: string | null;
                    time_taken?: number | null;
                    user_id?: string | null;
                    user_version_number?: number;
                    was_correct?: boolean | null;
                };
                Update: {
                    attempt_number?: number | null;
                    attempted_at?: string | null;
                    branch_id?: string;
                    id?: string;
                    question_id?: string | null;
                    selected_option_indices?: number[] | null;
                    subject?: string | null;
                    subject_id?: string | null;
                    time_taken?: number | null;
                    user_id?: string | null;
                    user_version_number?: number;
                    was_correct?: boolean | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'user_question_activity_branch_id_fkey';
                        columns: ['branch_id'];
                        isOneToOne: false;
                        referencedRelation: 'branches';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'user_question_activity_subject_id_fkey';
                        columns: ['subject_id'];
                        isOneToOne: false;
                        referencedRelation: 'subjects';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'user_question_activity_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    },
                ];
            };
            users: {
                Row: {
                    about: string | null;
                    avatar: string | null;
                    banner: string | null;
                    bookmark_questions: Json | null;
                    college: string | null;
                    deleted_at: string | null;
                    email: string | null;
                    id: string;
                    is_public: boolean | null;
                    joined_at: string;
                    name: string | null;
                    notification_tags: string[];
                    onboarding_completed: boolean;
                    settings: Json | null;
                    show_name: boolean | null;
                    targetYear: number | null;
                    total_xp: number | null;
                    username: string | null;
                    version_number: number;
                };
                ComputedFields: never;
                Insert: {
                    about?: string | null;
                    avatar?: string | null;
                    banner?: string | null;
                    bookmark_questions?: Json | null;
                    college?: string | null;
                    deleted_at?: string | null;
                    email?: string | null;
                    id?: string;
                    is_public?: boolean | null;
                    joined_at?: string;
                    name?: string | null;
                    notification_tags?: string[];
                    onboarding_completed?: boolean;
                    settings?: Json | null;
                    show_name?: boolean | null;
                    targetYear?: number | null;
                    total_xp?: number | null;
                    username?: string | null;
                    version_number?: number;
                };
                Update: {
                    about?: string | null;
                    avatar?: string | null;
                    banner?: string | null;
                    bookmark_questions?: Json | null;
                    college?: string | null;
                    deleted_at?: string | null;
                    email?: string | null;
                    id?: string;
                    is_public?: boolean | null;
                    joined_at?: string;
                    name?: string | null;
                    notification_tags?: string[];
                    onboarding_completed?: boolean;
                    settings?: Json | null;
                    show_name?: boolean | null;
                    targetYear?: number | null;
                    total_xp?: number | null;
                    username?: string | null;
                    version_number?: number;
                };
                Relationships: [];
            };
            users_social: {
                Row: {
                    codeforces_url: string | null;
                    discord_url: string | null;
                    github_url: string | null;
                    leetcode_url: string | null;
                    lemmy_url: string | null;
                    linkedin_url: string | null;
                    mastodon_url: string | null;
                    reddit_url: string | null;
                    spotify_url: string | null;
                    user_id: string;
                    x_url: string | null;
                    youtube_url: string | null;
                };
                ComputedFields: never;
                Insert: {
                    codeforces_url?: string | null;
                    discord_url?: string | null;
                    github_url?: string | null;
                    leetcode_url?: string | null;
                    lemmy_url?: string | null;
                    linkedin_url?: string | null;
                    mastodon_url?: string | null;
                    reddit_url?: string | null;
                    spotify_url?: string | null;
                    user_id: string;
                    x_url?: string | null;
                    youtube_url?: string | null;
                };
                Update: {
                    codeforces_url?: string | null;
                    discord_url?: string | null;
                    github_url?: string | null;
                    leetcode_url?: string | null;
                    lemmy_url?: string | null;
                    linkedin_url?: string | null;
                    mastodon_url?: string | null;
                    reddit_url?: string | null;
                    spotify_url?: string | null;
                    user_id?: string;
                    x_url?: string | null;
                    youtube_url?: string | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'users_social_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: true;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    },
                ];
            };
            weekly_revision_set: {
                Row: {
                    accuracy: number | null;
                    branch_id: string | null;
                    correct_count: number | null;
                    created_at: string | null;
                    exam_tags: string[] | null;
                    expires_at: string | null;
                    generated_for: string | null;
                    id: string;
                    start_of_week: string;
                    started_at: string | null;
                    status:
                        | Database['public']['Enums']['revision_status']
                        | null;
                    total_questions: number | null;
                };
                ComputedFields: never;
                Insert: {
                    accuracy?: number | null;
                    branch_id?: string | null;
                    correct_count?: number | null;
                    created_at?: string | null;
                    exam_tags?: string[] | null;
                    expires_at?: string | null;
                    generated_for?: string | null;
                    id?: string;
                    start_of_week: string;
                    started_at?: string | null;
                    status?:
                        | Database['public']['Enums']['revision_status']
                        | null;
                    total_questions?: number | null;
                };
                Update: {
                    accuracy?: number | null;
                    branch_id?: string | null;
                    correct_count?: number | null;
                    created_at?: string | null;
                    exam_tags?: string[] | null;
                    expires_at?: string | null;
                    generated_for?: string | null;
                    id?: string;
                    start_of_week?: string;
                    started_at?: string | null;
                    status?:
                        | Database['public']['Enums']['revision_status']
                        | null;
                    total_questions?: number | null;
                };
                Relationships: [
                    {
                        foreignKeyName: 'weekly_revision_set_branch_id_fkey';
                        columns: ['branch_id'];
                        isOneToOne: false;
                        referencedRelation: 'branches';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'weekly_revision_set_generated_for_fkey';
                        columns: ['generated_for'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    },
                ];
            };
        };
        Views: {
            active_weekend_subscriptions: {
                Row: {
                    auth_key: string;
                    endpoint: string;
                    p256dh_key: string;
                    user_id: string | null;
                };
                ComputedFields: never;
                Relationships: [];
            };
            dynamic_difficulty_stats: {
                Row: {
                    question_id: string | null;
                    question_rating: number | null;
                    subject_id: string | null;
                    subject_rating: number | null;
                    total_attempts: number | null;
                };
                ComputedFields: never;
                Relationships: [
                    {
                        foreignKeyName: 'user_question_activity_subject_id_fkey';
                        columns: ['subject_id'];
                        isOneToOne: false;
                        referencedRelation: 'subjects';
                        referencedColumns: ['id'];
                    },
                ];
            };
            v_user_cycle_stats: {
                Row: {
                    attempt_number: number | null;
                    attempted_at: string | null;
                    branch_id: string;
                    exam_tags: string[] | null;
                    id: string;
                    is_universal: boolean | null;
                    question_id: string | null;
                    subject: string | null;
                    subject_id: string | null;
                    time_taken: number | null;
                    user_id: string | null;
                    user_version_number: number;
                    was_correct: boolean | null;
                };
                ComputedFields: never;
                Relationships: [
                    {
                        foreignKeyName: 'user_question_activity_branch_id_fkey';
                        columns: ['branch_id'];
                        isOneToOne: false;
                        referencedRelation: 'branches';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'user_question_activity_subject_id_fkey';
                        columns: ['subject_id'];
                        isOneToOne: false;
                        referencedRelation: 'subjects';
                        referencedColumns: ['id'];
                    },
                    {
                        foreignKeyName: 'user_question_activity_user_id_fkey';
                        columns: ['user_id'];
                        isOneToOne: false;
                        referencedRelation: 'users';
                        referencedColumns: ['id'];
                    },
                ];
            };
        };
        Functions: {
            calc_user_metrics: { Args: { p_user_id: string }; Returns: Json };
            clear_user_data: {
                Args: Record<PropertyKey, never>;
                Returns: Json;
            };
            create_test_from_mock: {
                Args: {
                    p_branch_id: string;
                    p_mock_id: string;
                    p_record_activity?: boolean;
                };
                Returns: Json;
            };
            create_test_from_paper: {
                Args: {
                    p_branch: string;
                    p_branch_id: string;
                    p_duration_seconds: number;
                    p_optional_subject_ids?: string[];
                    p_paper_id: string;
                    p_paper_label: string;
                    p_record_activity?: boolean;
                    p_shift: number;
                    p_year: number;
                };
                Returns: Json;
            };
            delete_account: {
                Args: Record<PropertyKey, never>;
                Returns: undefined;
            };
            expire_mock_sessions: {
                Args: Record<PropertyKey, never>;
                Returns: number;
            };
            fetch_practice_questions: {
                Args: { p_last_fetched_at?: string; p_subject_id: string };
                Returns: {
                    added_by: string | null;
                    answer_text: string | null;
                    correct_answer: NonNullable<Json>;
                    created_at: string | null;
                    difficulty: string | null;
                    explanation: string | null;
                    id: string;
                    marks: number | null;
                    metadata: Json | null;
                    options: string[] | null;
                    question: string;
                    question_number: number | null;
                    question_type: string;
                    source: string | null;
                    source_url: string | null;
                    subject: string;
                    subject_id: string | null;
                    tags: string[] | null;
                    topic: string | null;
                    updated_at: string | null;
                    verified: boolean | null;
                    year: number;
                }[];
                SetofOptions: {
                    from: '*';
                    to: 'questions';
                    isOneToOne: false;
                    isSetofReturn: true;
                };
            };
            generate_topic_test: {
                Args: {
                    p_already_attempted_questions: boolean;
                    p_branch_id: string;
                    p_filters: Json;
                    p_question_count: number;
                    p_record_activity: boolean;
                    p_total_seconds: number;
                };
                Returns: Json;
            };
            generate_weekly_revision_set: {
                Args: {
                    p_branch_id: string;
                    p_target_exams: string[];
                    p_valid_subjects: string[];
                };
                Returns: Json;
            };
            get_critical_question_count:
                | { Args: { p_valid_subjects: string[] }; Returns: number }
                | {
                      Args: {
                          p_target_exams: string[];
                          p_valid_subjects: string[];
                      };
                      Returns: number;
                  };
            get_exam_subject_counts: {
                Args: { target_exams: string[] };
                Returns: {
                    exam_specific_count: number;
                    subject_id: string;
                }[];
            };
            get_mock_analysis: { Args: { p_test_id: string }; Returns: Json };
            get_mock_catalog: { Args: { p_branch_id: string }; Returns: Json };
            get_mock_discussions: {
                Args: {
                    p_cursor?: number | null;
                    p_limit?: number;
                    p_mock_id: string;
                };
                Returns: Json;
            };
            get_mock_leaderboard: {
                Args: { p_mock_id: string };
                Returns: Json;
            };
            get_pyq_paper_leaderboard: {
                Args: { p_paper_id: string; p_duration_seconds?: number };
                Returns: Json;
            };
            get_mock_session_time: {
                Args: { p_test_id: string };
                Returns: Json;
            };
            get_study_time_summary: {
                Args: Record<PropertyKey, never>;
                Returns: Json;
            };
            record_study_time: {
                Args: {
                    p_branch_id?: string | null;
                    p_day: string;
                    p_seconds: number;
                };
                Returns: undefined;
            };
            get_video_feedback: {
                Args: { p_question_id: string };
                Returns: Json;
            };
            set_video_feedback: {
                Args: { p_question_id: string; p_vote: number };
                Returns: Json;
            };
            suggest_video: {
                Args: { p_question_id: string; p_url: string };
                Returns: Json;
            };
            get_mock_summary: { Args: { p_test_id: string }; Returns: Json };
            get_monthly_donation_total: {
                Args: Record<PropertyKey, never>;
                Returns: number;
            };
            get_my_dashboard: {
                Args: Record<PropertyKey, never>;
                Returns: Json;
            };
            get_my_tier: { Args: Record<PropertyKey, never>; Returns: number };
            get_public_profile: { Args: { p_username: string }; Returns: Json };
            get_topic_counts: {
                Args: { p_subject_id: string };
                Returns: {
                    question_count: number;
                    subject_id: string;
                    topic: string;
                    unattempted_count: number;
                }[];
            };
            get_user_attempted_ids: {
                Args: { p_mode?: string; p_subject_slug?: string };
                Returns: {
                    question_id: string;
                }[];
            };
            get_user_bookmarks: {
                Args: { p_subject_slug?: string };
                Returns: {
                    created_at: string;
                    difficulty: string;
                    notes: string;
                    question: string;
                    question_id: string;
                    question_type: string;
                    subject_id: string;
                    subject_name: string;
                    subject_slug: string;
                    topic: string;
                }[];
            };
            get_user_tier: { Args: { p_user_id: string }; Returns: number };
            get_verified_donations: {
                Args: Record<PropertyKey, never>;
                Returns: {
                    actual_amount: number;
                    anonymous: boolean;
                    created_at: string;
                    donation_id: string;
                    message: string;
                    user_avatar: string;
                    user_banner: string;
                    user_id: string;
                    user_name: string;
                    user_notification_tags: string[];
                    verified: boolean;
                }[];
            };
            get_weekly_set:
                | { Args: Record<PropertyKey, never>; Returns: Json }
                | { Args: { p_branch_id: string }; Returns: Json };
            insert_user_question_activity_batch: {
                Args: { batch: Json };
                Returns: undefined;
            };
            internal_calc_exam_stats: {
                Args: { p_user_id: string; p_version_number: number };
                Returns: Json;
            };
            internal_calc_global_stats: {
                Args: { p_user_id: string; p_version_number: number };
                Returns: Json;
            };
            internal_calc_recent_history: {
                Args: { p_user_id: string; p_version_number: number };
                Returns: Json;
            };
            internal_calc_user_heatmap: {
                Args: { p_user_id: string; p_version_number: number };
                Returns: Json;
            };
            internal_calc_user_streaks: {
                Args: { p_user_id: string; p_version_number: number };
                Returns: {
                    learning_current_streak: number;
                    learning_longest_streak: number;
                    study_current_streak: number;
                    study_longest_streak: number;
                }[];
            };
            internal_get_user_goal_subjects: {
                Args: { p_user_id: string };
                Returns: {
                    subject_id: string;
                }[];
            };
            is_mock_question: {
                Args: { p_question_id: string };
                Returns: boolean;
            };
            notify_mocks: { Args: Record<PropertyKey, never>; Returns: number };
            practice_from_mock: { Args: { p_mock_id: string }; Returns: Json };
            prune_topic_test_history: {
                Args: Record<PropertyKey, never>;
                Returns: number;
            };
            recompute_user_tier: {
                Args: { v_user_id: string };
                Returns: undefined;
            };
            refresh_closed_mock_stats: {
                Args: Record<PropertyKey, never>;
                Returns: number;
            };
            refresh_dynamic_difficulty: {
                Args: Record<PropertyKey, never>;
                Returns: undefined;
            };
            refresh_question_peer_stats: {
                Args: Record<PropertyKey, never>;
                Returns: undefined;
            };
            refresh_question_peer_stats_for_questions: {
                Args: { p_question_ids?: string[] | null };
                Returns: undefined;
            };
            resolve_notification_target: {
                Args: { p_target: Json };
                Returns: string[];
            };
            resolve_segment: { Args: { p_target: Json }; Returns: string[] };
            search_users: {
                Args: { search_term: string };
                Returns: {
                    avatar: string;
                    id: string;
                    username: string;
                }[];
            };
            start_weekly_revision_set: {
                Args: { v_set_id: string };
                Returns: Json;
            };
            submit_test_grading: {
                Args: {
                    p_payload: Json;
                    p_remaining_time_seconds: number;
                    p_session_id: string;
                };
                Returns: Json;
            };
            toggle_question_bookmark: {
                Args: { p_note?: string; p_question_id: string };
                Returns: boolean;
            };
            trigger_donation_alerts: {
                Args: Record<PropertyKey, never>;
                Returns: undefined;
            };
            update_question_bookmark_note: {
                Args: { p_note?: string; p_question_id: string };
                Returns: undefined;
            };
            update_status_of_weekly_set: {
                Args: { v_set_id: string };
                Returns: Json;
            };
            user_can_access_mock: {
                Args: { p_mock_id: string };
                Returns: boolean;
            };
            user_can_upload_animated: {
                Args: Record<PropertyKey, never>;
                Returns: boolean;
            };
            user_has_question_in_session: {
                Args: { p_question_id: string };
                Returns: boolean;
            };
        };
        Enums: {
            revision_status: 'pending' | 'started' | 'expired';
        };
        CompositeTypes: {
            [_ in never]: never;
        };
    };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
    keyof Database,
    'public'
>];

export type Tables<
    DefaultSchemaTableNameOrOptions extends
        | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
        | { schema: keyof DatabaseWithoutInternals },
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals;
    }
        ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
              DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
        : never = never,
> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
}
    ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
          DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
          Row: infer R;
      }
        ? R
        : never
    : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
            DefaultSchema['Views'])
      ? (DefaultSchema['Tables'] &
            DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
            Row: infer R;
        }
          ? R
          : never
      : never;

export type TablesInsert<
    DefaultSchemaTableNameOrOptions extends
        | keyof DefaultSchema['Tables']
        | { schema: keyof DatabaseWithoutInternals },
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals;
    }
        ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
        : never = never,
> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
}
    ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
          Insert: infer I;
      }
        ? I
        : never
    : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
      ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
            Insert: infer I;
        }
          ? I
          : never
      : never;

export type TablesUpdate<
    DefaultSchemaTableNameOrOptions extends
        | keyof DefaultSchema['Tables']
        | { schema: keyof DatabaseWithoutInternals },
    TableName extends DefaultSchemaTableNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals;
    }
        ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
        : never = never,
> = DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
}
    ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
          Update: infer U;
      }
        ? U
        : never
    : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
      ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
            Update: infer U;
        }
          ? U
          : never
      : never;

export type Enums<
    DefaultSchemaEnumNameOrOptions extends
        | keyof DefaultSchema['Enums']
        | { schema: keyof DatabaseWithoutInternals },
    EnumName extends DefaultSchemaEnumNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals;
    }
        ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
        : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
}
    ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
    : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
      ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
      : never;

export type CompositeTypes<
    PublicCompositeTypeNameOrOptions extends
        | keyof DefaultSchema['CompositeTypes']
        | { schema: keyof DatabaseWithoutInternals },
    CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
        schema: keyof DatabaseWithoutInternals;
    }
        ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
        : never = never,
> = PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
}
    ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
    : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
      ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
      : never;

export const Constants = {
    graphql_public: {
        Enums: {},
    },
    public: {
        Enums: {
            revision_status: ['pending', 'started', 'expired'],
        },
    },
} as const;
