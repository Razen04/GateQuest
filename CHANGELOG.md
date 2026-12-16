# v0.12.5 - 2026-12-16 (Latest)

- Added a per-paper leaderboard for PYQ tests on the result page, ranked by score, time and earliest submission.
- Kept tier-gated Quest Mock questions out of the normal practice flow while beta mocks and shared links keep working.
- Showed the full study-time card with trend and branch comparison on mobile, and added daily study time (or NA for older days) to the activity heatmap tooltips.
- Fixed video suggestions and playback to accept YouTube `/live/` links with clip times.
- Added a setting to limit Aptitude and Engineering Mathematics to your branch by default, with an option to include all branches across the roadmap, practice, topic tests and revision.
- Added self-hosted TikZ diagram rendering in questions and explanations, with on-demand compilation, caching and a source fallback.
- Question headers and lists now include the paper set number, e.g. "GATE CS SET 1 2026".

# v0.12.4 - 2026-12-07

- Added study-time tracking with active-route detection, branch peer comparison and a 7-day sparkline on the dashboard.
- Scheduled mocks now stay in the dashboard hero rotation until the 24-hour takeover. The mobile hero is compact and swipeable.
- Mock results now grade every stored attempt server-side, are re-runnable, and no longer show skipped attempts as incorrect.
- Fixed mock time-taken with a hybrid wall-clock/per-question timer rule and cleaned up the attempt breakdown and duplicate leaderboard entry.
- Added video solutions with a Text/Video explanation switcher, click-to-load privacy-enhanced YouTube embed and ad-blocker guidance.
- Updated the FAQ with mocks, discussions, supporter tiers, notifications and account deletion. [FAQ](https://gate-quest.vercel.app/about)
- Polished mobile QuestionCard layouts and login theming, added a custom Google button, and fixed NAT/desktop action buttons and protocol-less social links.

# v0.12.3 - 2026-11-29

- Added a **Discussion** tab to Mock Test results with threaded replies, `#Q.No.` question references, `@username` mentions and notifications.
- Added basic client-side profanity moderation for discussion comments.
- Mock schedule and start notifications are now sent only to users of that mock's branch.
- Fixed peer-stat option distribution to ignore attempts without selected option indices in the total count.
- Added an in-app superuser mode to preview private leaderboards and profiles without changing their visibility settings.

# v0.12.2 - 2026-11-26

- Fixed time taken in Mock Test Leaderboard.
- Fixed theming in few components.
- Refactored Mock Test result into tab layout.

# v0.12.1 - 2026-11-24

- Fixed the error in PYQ mode custom test being all wrong with the numbering and result page. Old tests can't be fixed, further new tests won't have any issues (hope so). _Tanks_ [@Aliya_TM](https://gate-quest.vercel.app/u/Aliya_TM) for reporting the issue.
- **NOTE**: Please keep reporting issues and use Discord or Github so that it can reach me faster. Do join the Discord.
- Added **Add to your Calendar** button for upcoming mocks.

# v0.12.0 - 2026-11-21

- Donations auto-verify within ~5 minutes (mostly maybe); uncertain matches alert the admin for manual review. [#112](https://github.com/Razen04/GateQuest/issues/112)
- Donations page redesigned with Mission/Contribute tabs, a live ₹2,500 monthly infrastructure goal, and the public patron ledger with perks for donors. More at [Donation Page](https://gate-quest.vercel.app/donate)
- Added [Mock Tests](https://gate-quest.vercel.app/topic-test-generate?tab=mocks). Papers open at a scheduled time, with a lobby countdown before you can start.
- Question accuracy colors are now threshold-based instead of always green.
- Fixed pacing chart bars to correctly reflect correct/incorrect/skipped status.
- Fixed the behaviour of "Include Attempted Questions" toggle to not include any seen question if turned off in the tests. [#117](https://github.com/Razen04/GateQuest/issues/117) by [@Morpheus004](https://github.com/Morpheus004)
- Topic Test history sync fixed. [#116](https://github.com/Razen04/GateQuest/issues/116)
- Read notifications of last 30 days remain visible in the notification tab.
- Added [Privacy Policy](https://gate-quest.vercel.app/privacy) and [Terms of Service](https://gate-quest.vercel.app/terms) pages.

# v0.11.0 - 2026-10-23

- Revamped notifications with targeting and cross-device read state. [#10](https://github.com/Razen04/GateQuest/issues/10)
- Added a first-time onboarding flow for username, goal, year, and profile. [#114](https://github.com/Razen04/GateQuest/issues/114)
- Practice tab now shows per-exam stats. Removed subject stats from the Dashboard.
- Profile bio, social links, and account deletion are available to everyone.
- Username is set once during onboarding and displayed read-only.
- Faster dashboard loads with fewer network calls.

# v0.10.12 - 2026-10-09

- Added **GATE XL (Life Sciences) PYQ Mocks** (2016–2026, 10 papers), **GATE EC (Electronics) PYQ Mocks** (2014–2026, 21 papers). [#48](https://github.com/Razen04/GateQuest/issues/48)
- Fixed unusually high Supabase API usage after the previous release.
- Minor UI fixes to the dashboard activity heatmap on mobile.
- Clear cache and re-login if having issues due to Cloudflare issue. If issue persist then contact via Discord or Github.

# v0.10.11 - 2026-10-06

- Added **PYQ Mock Tests**: Practice full GATE papers (2014–2026, except EC and XL, they will be added soon) in exam conditions with a timer, palette, and end-of-test review. Partial papers show what was excluded and why. [#48](https://github.com/Razen04/GateQuest/issues/48)
- Added **guest mode**: Attempt CS questions without signing up. Progress won't sync until you log in. [#106](https://github.com/Razen04/GateQuest/issues/106)
- Added an **offline banner** that appears when the connection drops and dismisses on reconnect. Eventually I will add offline-mode. [#4](https://github.com/Razen04/GateQuest/issues/4)
- Added **option-wise peer distribution**: After revealing an answer, each option shows what percentage of users picked it. Works for MCQ and MSQ. [#68](https://github.com/Razen04/GateQuest/issues/68)
- Improved rendering performance across the app.
- Fixed settings not hydrating after login when beta mode was toggled before logout.
- Fixed `useBookmark` crashing when auth state changed mid-session.
- Fixed settings changes being dropped if another setting was toggled within the debounce window.

# v0.10.10 - 2026-08-26

- Added GATE XL (Life Sciences) PYQs from 2016–2026, except 2022. Help is needed to source the 2022 PYQs. More PYQs will be added subsequently.
- Fixed keyboard shortcut usage in MSQs. [#99](https://github.com/Razen04/GateQuest/issues/99)
- Fixed double counting in Target Study Roadmap. [#97](https://github.com/Razen04/GateQuest/issues/97)
- Added Branch filter in Engineering Maths and Aptitude. [#96](https://github.com/Razen04/GateQuest/issues/96)
- Added a _Record Test Activity_ toggle to Topic Test Configuration, allowing users to prevent test attempts from affecting dashboard statistics.
- Fixed incorrect time recording for Topic Tests.
- Minor UI and usability changes.

# v0.10.9_1 - 2026-08-08

- Fixed the accuracy calculation. I think. Fixes [#94](https://github.com/Razen04/GateQuest/issues/94).
- Improved dashboard loading speed by adding database indexes.
- Added LeetCode and Codeforces to social links (currently in beta).

# v0.10.9 - 2026-08-07

- **Fresh UI**: A cleaner, more modern look across the app.
- **Better Bookmarks**: Add optional notes (up to 100 characters), edit them anytime, and filter to bookmarked questions only. Existing bookmarks are preserved. Implements [#85](https://github.com/Razen04/GateQuest/discussions/85) and [#17](https://github.com/Razen04/GateQuest/issues/17).
- **Faster Dashboard**: Improved dashboard fetching logic. Fixes [#81](https://github.com/Razen04/GateQuest/issues/81).
- **Beta Channel**: Opt into beta builds from **Settings** to try upcoming features.
- **Profile (Beta)**: Added a new Profile section. Implements [#47](https://github.com/Razen04/GateQuest/issues/47).
- **Account Deletion (Beta)**: You can now safely delete your account. Implements [#80](https://github.com/Razen04/GateQuest/issues/80).
- **Smart Revision**: Create revision sets every 3 days.
- **Topic Test**: This is resumed, but may have to stop again if any anamoly is found.
- **Bug Fix**: Route Space/Enter to Submit when option is selected. Fixes [#71](https://github.com/Razen04/GateQuest/issues/71) by [@kd-prashant](https://github.com/kd-prashant).

# v0.10.8 - 2026-05-23

- Refactored the codebase for better maintainability.
- Added Web Push Notifications, install the website as an app more about it in the About page FAQ section and get notifications. Added [#75](https://github.com/Razen04/GateQuest/issues/75).
- Added "Continue Where You Left Off" section in dashboard. Added [#76](https://github.com/Razen04/GateQuest/issues/76).

# v0.10.7 - 2026-04-21

- Added **AskAI** feature to clear your doubts with your favorite AI for free. Look into App Settings for more info.
- Added **GATE ME (Mechanical Engineering)** PYQs.
- Images will load quickly after the first load. Fixes [#61](https://github.com/Razen04/GateQuest/issues/61).
- Topic Test Bug is fixed with some new UI. Fixes [#63](https://github.com/Razen04/GateQuest/issues/63).
- Streak Map is fixed with new UI. Fixes [#64](https://github.com/Razen04/GateQuest/issues/64).
- Added GATE calculator in the Topic Test.
- Small UI changes.

# v0.10.6 - 2026-04-14

- Topic Test has more analysis now and better layout. Fixes [#53](https://github.com/Razen04/GateQuest/issues/53).
- Fixed bug not showing real count of users solving the problem.
- You can see your own answer in numerical questions now.
- Only verified questions will be fixed.
- Sidebar comes back after window changes. Fixes [#58](https://github.com/Razen04/GateQuest/issues/58).
- Removed unverified GATE EC questions for now, will add them eventually after fixing them at my own pace.

# v0.10.5 - 2026-03-31

- No need to add goals again after a re-login if once done before. Fixes [#46](https://github.com/Razen04/GateQuest/issues/46).
- A user can't attempt questions from another branch which they can acess via shared link. Fixes [#45](https://github.com/Razen04/GateQuest/issues/45).
- The timer will now show how much time it took to attempt the question and also won't run after a question is answered.
- Now questions list support multi-filter selection. Fixes [#5](https://github.com/Razen04/GateQuest/issues/5).
- Now every question in the app will have user engagement shown. Fixes [#49](https://github.com/Razen04/GateQuest/issues/49).
- Images will be adjusted to dark mode.

# v0.10.4 - 2026-03-11

- Added GATE EE (Electrical Engineering) PYQS. Will have many issues, I hope you guys report questions so I can fix them incrementally.
- Fixed unnecessary DB calls via Smart Revision.
- Updated FAQs section.
- Updated assets, let's see how they look, you might have to reinstall the PWA for ew assets to show up.

# v0.10.3 - 2026-03-09

- Added GATE EC (Electronics & Communication Engineering) PYQs.

# v0.10.2 - 2026-03-07

- Added GATE DA (Data Science & Artificial Intelligence) PYQs.
- Removed Guest Mode in the Practice Tab as of now.
- Fixed URL params to include exam filter too.

# v0.10.1 - 2026-03-05

- Added ISRO CS PYQs.
- Fixed question counts error and proper stats calculation.
- Added a dropdown to show individual exam statistics.

# v0.10.0 - 2026-03-03

- Extended the Keyboard shortcuts for the main practice page in the app and also added visual indicators. Fixes [#38](https://github.com/Razen04/GateQuest/issues/38).
- Numerical Answers now support range based answers, exact answers, multiple answers and answers with tolerance as these happen very frequently in competitive exams. Fixes [#39](https://github.com/Razen04/GateQuest/issues/39).
- Added dynamic difficulty feature for both Subjects and Questions. [#35](https://github.com/Razen04/GateQuest/issues/35).
- Expanding the scope of the project as a whole to include other branches and exams. This can be buggy so maybe clear cache for this and re-login, I will be monitoring this.

# v0.9.5 - 2026-02-08

- Added Clear Data feature, to clear your current progress and start fresh for new session. It has a limit for doing this at most 5 times only. Implemented [#33](https://github.com/Razen04/GateQuest/issues/33).
- Added Changelog button to see the changelogs without visiting [Github](https://github.com/Razen04/GateQuest). Implemented [#40](https://github.com/Razen04/GateQuest/issues/40).
- Updated the GATE exam date for next year and also the heatmap. Will add a way to view the last year data irrespective of the version of the account you are on.
- Clicking on the GATEQuest icon on the Navbar in mobile devices will bring to Dashboard.

# v0.9.4-hotfix - 2026-02-01

- Fixed the ActionButtons in the QuestionCard bug for desktop screen.
- Added last version changelog.

# v0.9.4 - 2026-01-30

- Re-embracing rounded corners.
- Fixed issue [#37](https://github.com/Razen04/GateQuest/issues/34).
- Fixed [#36](https://github.com/Razen04/GateQuest/issues/36).

# v0.9.3 - 2026-01-24

- Removed ugly scrollbars in chrome browsers (need to be tested).
- Auto-refresh logic for questions added, now no more clear cache and re-login.

# v0.9.2 - 2026-01-14

- Updated mobile dock to make it more clean and modern.
- Updated site.webanifest with new screenshots.

# v0.9.1 - 2026-01-14

- Updated the GATE exam date and completion date.

# v0.9.0 - 2026-01-12

- Added **Topic Test** feature, will add documentation for Supabase in next minor version.
- Added animated API support.
- Removed ghost API calls.
- Fixed bug which prevented changing name.
- Added [Dexie](https://dexie.org/) for indexedDB and for future local-first solution.

# v0.8.0 – 2025-12-16

- Added **Smart Revision** feature. See [SUPABASE DOCS](https://github.com/Razen04/GateQuest/blob/master/SUPABASE_DOCUMENTATION.md) for more information.
- Rolled out **AI explanations**. Explanations for questions will be added incrementally.
- Removed copy link from donations page for now and updated the instructions accordingly.
- Implemented ShadCN in the project which fixes Issue [#12](https://github.com/Razen04/GateQuest/issues/12)
- Added **Changelog** page to track updates and releases.
