import type { Faq } from '../types/Faq.ts';

export const faqs: Faq[] = [
    // --- The Basics: What is this and what does it cost? ---
    {
        question: 'What is GATEQuest?',
        answer: [
            {
                type: 'text',
                content:
                    'GATEQuest is a free, open-source platform designed to help students prepare for the GATE (Graduate Aptitude Test in Engineering) exam. My goal is to provide high-quality PYQs and mock tests in a modern, user-friendly interface.',
            },
        ],
    },
    {
        question: 'Is the platform completely free?',
        answer: [
            {
                type: 'text',
                content:
                    'The core platform — practice, PYQs, topic tests, mock attempts, scores and discussions — is free to use. Optional ',
            },
            {
                type: 'link',
                text: 'supporter tiers',
                href: 'https://gate-quest.vercel.app/donate',
            },
            {
                type: 'text',
                content:
                    ' unlock cosmetic perks and extras like in-depth mock analysis. There are no ads or forced payments.',
            },
        ],
    },
    {
        question: 'Will you put Ads?',
        answer: [
            {
                type: 'text',
                content:
                    'Nope, that would defeat the purpose of being distraction-free. If money ever becomes a problem, I will ask for donations upfront or close the project.',
            },
        ],
    },
    {
        question: 'Is there an Android app or an iOS app?',
        answer: [
            {
                type: 'text',
                content:
                    'There is no native app right now. GATEQuest is a PWA, so you can install it on your phone from the browser. Here is a quick guide: ',
            },
            {
                type: 'link',
                text: 'PWA installation guide',
                href: 'https://www.youtube.com/watch?v=iJteraObjgs',
            },
        ],
    },

    // --- Content: What's on the platform? ---
    {
        question: 'What is the source of questions?',
        answer: [
            { type: 'text', content: 'The source for questions is the ' },
            {
                type: 'link',
                text: 'GOPDF PYQs repository',
                href: 'https://github.com/GATEOverflow/GO-PDFs',
            },
            { type: 'text', content: ' and official GATE Paper Archive.' },
        ],
    },
    {
        question: 'Are all questions present in the app?',
        answer: [
            {
                type: 'text',
                content:
                    'Except for descriptive and out-of-syllabus questions, all are present in the app (currently for CS, DA, EC, EE, ME and XL branches). I may add descriptive questions in the future.',
            },
        ],
    },
    {
        question: 'What are Mock Tests?',
        answer: [
            {
                type: 'text',
                content:
                    'Mock Tests are scheduled papers for each branch. They open at a fixed time, show a countdown in the lobby, and close after the window ends. You can see scores after release, compare on the leaderboard, and discuss the paper with other students. ',
            },
            {
                type: 'link',
                text: 'Browse mock tests',
                href: 'https://gate-quest.vercel.app/topic-test-generate?tab=mocks',
            },
            { type: 'text', content: '.' },
        ],
    },
    {
        question: 'Why are some mock analyses or leaderboards locked?',
        answer: [
            {
                type: 'text',
                content:
                    'Attempts and scores are always free. For non-beta mocks, deep analysis, question-by-question review, practice-from-mock and the leaderboard unlock at Bronze tier (₹50 cumulative). Beta mocks are free for everyone. You can also practice a mock after its window closes without a tier.',
            },
        ],
    },
    {
        question: 'What if I find an error in a question?',
        answer: [
            {
                type: 'text',
                content:
                    'Please report it from inside the app using the report button on the question. Everything is maintained manually, so reports are the fastest way to make the app better for everyone.',
            },
        ],
    },

    // --- Community: How can I get involved? ---
    {
        question: 'How can I contribute to the project?',
        answer: [
            {
                type: 'text',
                content:
                    'I welcome all contributions! Whether you are a developer or a designer, the best place to start is our ',
            },
            {
                type: 'link',
                text: 'GitHub repository',
                href: 'https://github.com/Razen04/GateQuest',
            },
            { type: 'text', content: '. You can also join our ' },
            {
                type: 'link',
                text: 'Discord',
                href: 'https://discord.gg/dFmg3g52c5',
            },
            { type: 'text', content: ' to discuss ideas.' },
        ],
    },
    {
        question: 'How can I report a bug or request a feature?',
        answer: [
            {
                type: 'text',
                content:
                    'The best way to report a bug or suggest a new feature is by opening an issue on our ',
            },
            {
                type: 'link',
                text: 'GitHub repository',
                href: 'https://github.com/Razen04/GateQuest/issues',
            },
            {
                type: 'text',
                content:
                    '. This helps track all feedback in one place. You can also join our ',
            },
            {
                type: 'link',
                text: 'Discord server',
                href: 'https://discord.gg/dFmg3g52c5',
            },
            { type: 'text', content: ' and report the issue directly.' },
        ],
    },
    // --- Supporter tiers ---
    {
        question: 'What do supporter tiers unlock?',
        answer: [
            {
                type: 'text',
                content:
                    'Bronze (₹50 cumulative) unlocks tier frames, avatar and banner uploads, all accent themes, AMOLED mode, custom AI prompts, mock analysis and unlimited test history. Gold (₹169) adds animated avatars and banners plus a Discord patron role. Platinum (₹569) adds the Platinum frame and name color. See the ',
            },
            {
                type: 'link',
                text: 'donation page',
                href: 'https://gate-quest.vercel.app/donate',
            },
            { type: 'text', content: ' for the full list.' },
        ],
    },

    // --- Policies: Important details about usage ---
    {
        question: 'What about privacy?',
        answer: [
            {
                type: 'text',
                content:
                    'You can use most of the platform without signing in, but progress, analytics and discussions require an account. Data collection is minimal: your email cannot be changed, while name, institution and other profile details can be edited or left fake. See the ',
            },
            {
                type: 'link',
                text: 'Privacy Policy',
                href: 'https://gate-quest.vercel.app/privacy',
            },
            { type: 'text', content: ' for details.' },
        ],
    },
    {
        question: 'What about Terms-of-Service(ToS)?',
        answer: [
            {
                type: 'text',
                content: 'The terms are very clear and can be read from here: ',
            },
            {
                type: 'link',
                text: 'Terms-of-Service',
                href: 'https://gate-quest.vercel.app/terms',
            },
            { type: 'text', content: ' for details.' },
        ],
    },
    {
        question: 'Which notifications will I receive?',
        answer: [
            {
                type: 'text',
                content:
                    'In-app notifications are scoped to your chosen branch, so you only hear about mocks relevant to you. You also get notified when someone replies to your comment or mentions you with @username. Notifications are kept for the last 30 days.',
            },
        ],
    },
    {
        question: 'Can I delete my account?',
        answer: [
            {
                type: 'text',
                content:
                    'Yes. Account deletion is available in Account Settings. Your identity is detached, stored uploads are removed, and any comments or reports you made are kept anonymously as "Deleted-User" so shared discussions stay intact.',
            },
        ],
    },
];
