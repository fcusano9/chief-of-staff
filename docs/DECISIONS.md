# Decision log

Newest first. Each entry records what was decided, why, and who decided. Add an entry whenever a choice would surprise someone reading the code later. When a later decision replaces part of an entry, the older entry says so with a **Later:** note rather than being rewritten.

### 2026-12-30 · A simpler Today: Do next only, today's briefing only (Frank)
Frank's choices for issue #89, part of #79 (mockup `design/today-cleanup.html`, approved). Today repeated the same facts in several places: count tiles, Focus, and the briefing's Follow up and New.
- **Removed:** the four count tiles (the Tasks and Waiting tabs show the same), the briefing's Follow up and New (#73), and its Review suggestions button (the Review tab shows the count). The AI is no longer asked for Follow up or New. Who to chase stays on the Waiting card.
- **Focus hides** while today's briefing has a Do next, since both answer "what should I work on". It shows when there's no briefing today or Do next is empty.
- **Only today's briefing shows.** Until one is written, the card is just Briefing, History, and Write today's briefing, so the user writes one each day instead of reading a stale one. Earlier briefings stay in History.
- **The briefing stays full width;** Meetings and the Waiting card sit side by side below it.
- Older saved briefings keep their Follow up and New data, but History no longer shows them.

### 2026-12-29 · Context updates skip Review; task context merged into status updates (Frank)
Frank's choices for issue #78 (mockup `design/auto-context.html`, approved). He accepted almost every context update, and reviewing them made imports slow, so only suggestions that change something stay in Review.
- **Added without review:** project and person context (including a new role or company), and status updates that don't move a due date. Each only adds a dated line to Updates, marked with the import's name. This is a third exception to "the AI only proposes", next to status cards and AI priority changes.
- **Still reviewed:** new tasks, replies, projects, and people, Waiting on, Looks done, and status updates that move a due date, because a date change moves the task's score.
- **Task context removed:** it saved exactly what a status update saves, and the local model could return the same fact as both. The AI is no longer offered it; status updates carry the "lasting fact" wording.
- **Undo kept out of the way:** a hover × on each line in the Updates window, no confirm. No count in Review (the mockup's recommended "None", approved with the rest); the toast and Recent imports count them.
- **Re-runs go to Review** (added in the build, not in the mockup): if an import already added updates, a re-run's suggestions all wait in Review, since the AI would likely repeat lines it added before.

### 2026-11-19 · Model tests and the Effort setting (Frank)
Frank's choices for issue #67 (mockup `design/model-test.html`, approved after three rounds). The goal is to find the cheapest model and effort that doesn't make imports worse.
- **Behind a Developer Tools switch in Settings,** in the installed app too, not only in dev mode, because the point is testing on real imports. Effort shows only while the switch is on.
- **Model tests rebuild an import's input** rather than saving a snapshot of it with every import. Frank didn't want snapshots kept for every import. The rebuild leaves out tasks, projects, and people that came from that import or later, reopens tasks finished since, and drops later updates and AI priority changes. It doesn't replay Activity to undo later edits (renamed tasks, moved dates), which would add a lot of code for little gain: every model in a test gets the same rebuilt input, so the comparison stays fair.
- **Scored by the user's marks, not an answer key:** with real data there's no right answer, so each suggestion is marked accepted or rejected. Suggestions aren't matched across models, which keeps it simple.
- **One Effort for every AI use,** not just imports. Claude's Default keeps today's levels (Medium for imports, Low for the rest); any other level applies everywhere. Names are friendlier than Anthropic's (Extra for xhigh, Max for max). Ollama has Effort plus a separate Passes line.
- **Up to 6 models per test:** more columns get too narrow to compare, and runs add up fast.

### 2026-11-19 · Claude caches the repeated part of imports (Frank)
**Why:** mail imports cost far more than other imports because each conversation is its own request, and every request repeated the instructions and the whole task, project, and people list. Frank chose prompt caching because the AI reads exactly the same text, so accuracy doesn't change.
- **The calendar moved after the cached part** for Claude, because it starts on each item's date and would otherwise change the instructions from one email to the next. Ollama's prompt is unchanged.
- **A mail run sends one snapshot** of the tasks, projects, and people to every conversation. The trade-off: a change made during the run, such as an earlier conversation's AI priority change, is sent from the next run on. Answers are still checked against the current data.
- **Every Claude import is cached,** including a single pasted one, which then costs about 25% more for its repeated part. Reuse within 5 minutes pays it back.
- **Not done:** sending several conversations in one request (Frank declined: the AI could mix threads up). The Batch API (half price, but results arrive later and the refusal fallback can't be used) is undecided.

### 2026-11-17 · Merging two tasks or waiting items (Frank)
Frank's choices for issue #60 (mockup `design/merge-tasks.html`, approved):
- **Starts from the task editor** (a Merge button next to Delete) or Ctrl+K "Merge with…", not from selecting two rows in a list.
- **Same list only:** a task merges with a task, a waiting item with a waiting item. Done items can't be merged.
- **The open item is kept; the other is removed** once its Notes, subtasks, Updates, Activity, and linked imports have moved in. He chose this over marking it Done, which would count it in Done lists and the weekly review's Completed.
- **Both status cards and AI priority changes are cleared,** since each described only half of the work.
- **Notes are joined with a blank line**, with nothing added to name the other item.
- Moved Activity lines keep where they happened ("on “old title”"), and their due-date moves don't count as the kept task slipping in the weekly review.

### 2026-11-14 · Calendar read, step 1: meetings on Today (Frank)
Frank chose the calendar read as the next roadmap item and how it works (mockup `design/calendar-today.html`, layout A approved):
- **Four uses, in three PRs:** (1) read the calendar and show it on Today, linked to People and tasks; (2) the daily briefing uses meetings; (3) meeting prep, written only when the user clicks ✦ Prep, on a card, never to Review. Each lands as its own PR with testing in between.
- **Read automatically:** at startup and on the 30-minute timer, unlike mail. Reading sends nothing anywhere; nothing is kept on disk (the week lives in memory). Only the current week, Sunday to Saturday, matching Weekly.
- **Both computers:** classic Outlook's default calendar on Windows (`outlook.ps1 -Action calendar`), Apple Calendar on the Mac through EventKit (`calendar/applecalendar.jxa`). EventKit was chosen over scripting Calendar.app: it lists each occurrence of a repeating meeting and read a week of real meetings in about 0.2 seconds, while Calendar.app's scripting took 25 seconds to find one event. Calendar.app is used only to show a meeting's day ("Open in Calendar"), since finding a single event through it is too slow.
- **Mac calendars are chosen in Settings** (Apple Calendar box, nothing ticked at first), because Calendar's calendars can't be matched to the Apple Mail accounts.
- **Left out:** declined, cancelled, all-day, shown as Free, and private entries. EventKit doesn't say whether an entry is private, so on the Mac private entries are shown.
- **Links are by people only:** attendees match People by email, then name; a meeting counts the open tasks and waiting items whose Asked by or Waiting on person is in it. Meetings aren't matched to projects (that would mean guessing from titles).
- **For step 2 (decided now):** when Claude is selected, meeting titles, times, attendee names and the invite text (shortened) may be sent with the briefing.

### 2026-11-13 · Calmer list screens (Frank)
Frank found the Tasks page too busy. His choices (mockup `design/tasks-page-calmer.html`, approved after five rounds):
- **Project chips stay, on one line.** All is pinned on the left; the other projects scroll sideways (wheel, trackpad, or ‹ › arrows that show on a side with more), busiest first, then No project, each with its count. He chose sideways scrolling over "as many as fit, the rest in a More menu", and most open tasks over most urgent task as the order (it moves around less). The chips filter in the screen rather than the database, so they can count every project.
- **Lists are always grouped:** Tasks into Overdue, This week (due by Saturday) and Later; Waiting into Follow up and Waiting. He chose always-on over a setting. Done lists aren't grouped.
- **Rows show the project once** (the stripe, not a label too) on Tasks, Waiting and the project and person editors' task lists. On Tasks and Waiting the project and priority reason show on hover; Spacious keeps the reason line. Waiting rows still name who they wait on. Today keeps its labels.
- **Score marks go before the number** (✦ for an AI change, * for set by hand) so the scores line up.
- **Task editor:** Activity folds to one line with its count; a task with no subtasks shows only "+ Add subtask"; the AI change, Set by hand and Follow-ups sit under Adjust, with "✦ Includes an AI change" on the card.
- **More side space** on every list-and-editor screen, and explaining sentences removed (empty editor panels, empty Updates, the People weight and brief hints). People's Company and Open asks filters joined the search row.

### 2026-11-09 · Simpler text import, AI-named imports, Copilot Prompt Generator, light-grey buttons (Frank)
Frank's choices (mockup `design/import-text.html`, approved after five rounds):
- **Type pills, Title and From are gone** from the text import: they only labeled the item for the AI and the lists. The date stays, at the top right, because it's the one detail with an effect.
- **The AI names each import** (and corrects its type) with Claude or Ollama; Basic keeps the first line; a file keeps its file name; the user can rename from Recent imports (the AI never renames it after that).
- **Relative dates count from the item's date** (found while answering Frank's question: the item's date was sent but "Friday" was always counted from today).
- **Copilot Prompt Generator:** a button at the top right of Import opening a pop-up (Frank chose this over a section of its own and over a panel inside the text card). It builds the Teams chats or meetings prompt for an exact time span, starting where the last imported answer ended, so imports don't overlap. Copilot is asked to start its answer with a marker line; importing it records the span (`copilot_coverage`), names and dates the import. A copied but unused prompt records nothing, so nothing is skipped. The prompt text moved from `docs/COPILOT-PROMPTS.md` into `src/main/services/copilot.ts`.
- **Light-grey main button in dark mode** (`--primary-bg: #c9c9d1`, dark text), on every screen. Frank found white too bright, a dark grey too dark, and preferred light grey to a pale accent. Light mode is unchanged.

### 2026-11-07 · Top bar: Import and Review in their own group; arrow keys switch tabs (Frank)
**Why:** the old order (Today, Weekly, Tasks, Review, Waiting, Projects, People, Prep, Archive, Import) didn't follow how the day goes, and Import and Review are a separate daily step. The tabs are now Today, Tasks, Waiting, Weekly | Projects, People, with a boxed Import / Review group next to the search box. Import is tinted with the accent so it stands out. Review shows only while it has items (or while it's open, so it doesn't vanish when the last item is accepted). Prep and Archive are hidden until they're built. ← and → step through the tabs and stop at the ends; they do nothing while typing, with a window open, or while the list/details divider has focus (it resizes with ← →). G then I goes to Import. Chosen from the options in `design/top-bar-tabs.html`.

### 2026-11-07 · Mac mail through Apple Mail; Open in and Save to Drafts on both computers (Frank)
Frank's choices (research in ROADMAP.md "Mac mail", mockup `design/apple-mail.html`, approved after two rounds):
- **Apple Mail first** on the Mac, then Thunderbird, then Airmail and eM Client if it doesn't work out. New Outlook for Mac has no scripting, and Graph needs IT. Apple Mail reaches Microsoft 365 over EWS, which Microsoft is retiring by 2027-04-01, so this may stop working before Apple ships Graph support.
- **One mail source per computer:** Windows shows only Outlook, the Mac only Apple Mail. Both Import cards show the mailbox address next to the Check button (Frank asked for the address instead of "Inbox and its subfolders, plus Sent Items").
- **Accounts are chosen in Settings** (Mac only), nothing ticked at first, so personal accounts in Mail aren't read.
- **Two ways to finish a reply, on both computers:** Open in Outlook / Mail (a reply window to finish) and Save to Outlook / Mail Drafts. Frank wants to try both and may keep one. Neither sends.
- **No explaining sentences in the app** (Frank, during the mockup): see AGENTS.md.
- **Decided while building:**
  - **Conversations** come from Exchange's Thread-Index header (the first 22 bytes are shared by every message in an Outlook conversation); mail without one is grouped by its subject without "RE:"/"FW:", joining a Thread-Index conversation with the same subject. Apple Mail has no conversation object for scripts.
  - **Message text is read only for what the AI reads** (at Read, not Check): Mail takes about a third of a second per message for text, against about 4 seconds to check 3 days of mail without it.
  - **No quoted email in Apple Mail replies (Frank):** setting a reply's text through Mail's scripting replaces Mail's own quote of the original (found on real Mail). Adding the original back as plain text was tried; Frank chose to leave it out, since the reply is still threaded (`In-Reply-To`) and mail apps link it to the conversation. Outlook replies on Windows keep Outlook's own quote.
  - **Recipients** for Reply and Reply all are worked out from the email's From, To, Cc and Reply-To (Apple Mail can't preview a reply without making one).
  - The script is `src/main/mail/applemail.jxa` (JavaScript for Automation, run with `osascript`); the `.jxa` name stops Vite and Vitest from loading it as a module.

### 2026-11-06 · Release builds: unsigned, Apple silicon only, saved as drafts (Frank)
Pushing a version tag builds the Windows installer and the Mac disk image on GitHub and saves them to a draft release, which is published by hand after a check. **Why unsigned:** signing costs money (Apple Developer account $99/year, plus a Windows certificate), so users click past a warning instead; signing can be added to the same workflow later. The Mac build is ad-hoc signed, because Apple-silicon Macs refuse a fully unsigned app, and has hardened runtime off, which only notarized apps need. **Apple silicon only:** covers the Macs it's used on and keeps the download small.

### 2026-11-06 · The repo is public, MIT licensed (Frank)
**Why:** the app isn't specific to any company, and on a public repo GitHub's code scanning, secret scanning and branch protection are free. Company-specific text was replaced first: sample data uses a fictional company (Stark Industries). Older commits are left as they are. CI (typecheck and tests on Windows and Linux) must pass before a PR merges, and Dependabot proposes package updates weekly. An override in `package.json` pins `minimatch` to a fixed version until electron-builder ships one.

### 2026-11-06 · Draft replies: on the task, preview first, saved to Drafts only (Frank)
Frank's choices, asked up front (mockup `design/draft-reply.html`, approved after three rounds):
- **On the task only**, for tasks linked to an email (not in Review or on the import).
- **Preview, then save:** nothing reaches the mail app until the user saves or opens the draft. It's never sent; the user sends it from Outlook. The task stays open; Activity notes it.
- **The first draft is the AI's alone.** Frank removed the note box from the first draft; Try again takes an optional note instead.
- **Style:** one "Writing style for draft replies" note in Settings → AI, not learning from sent mail (which would send more of his mail to the AI).
- **Decided while building:** recipients come from Outlook itself (a reply object read and discarded), not the AI; missing facts become [placeholders]; drafts aren't stored in the app.
- **Later, which email:** first the newest email in the conversation, asked of Outlook live so follow-ups stay in the chain, with a short follow-up nudge when it's the user's own. **Nov 17 (issue #61, Frank):** the last email that included the person the task is with, the sender of the email the task was created from (not Asked by, which isn't always set or linked to an address). Automatic replies don't count, and an internal side discussion after it is context, not the email answered.
- **Later, recipients:** the AI first picked Reply or Reply all, marked "AI pick". **Nov 18 (Frank):** every draft is Reply all on the email answered, adding no one, with no switch (mockup `design/reply-all.html`). It keeps the rules and the card simple; recipients can still be edited in the mail app.
- **Later, the Mac:** first the card said "Draft replies only work with Classic Outlook on Windows" (still shown when there's no mail app). Apple Mail support came on Nov 7.

### 2026-11-06 · All AI wording in one file, prompts.ts (Frank)
Every string sent to an AI moved into `src/main/ai/prompts.ts`, with a comment on each entry saying what it's for, so prompts can be tuned in one place. Frank first asked for a key-value resource file; Markdown and TOML were considered, and a TypeScript file won because typos in names or placeholders become typecheck errors, limits come straight from the constants the code enforces, and comments show on hover. Every AI limit, including how much is sent and the local model's memory, moved into `src/main/ai/limits.ts` alongside it (Frank). Entries are whole blocks with placeholders rather than one key per phrase, so each instruction is read in context. A snapshot test (`tests/prompts.test.ts`) proved the move changed no request, and shows every later wording change in the PR diff.

### 2026-11-06 · "Where this stands" joins the next action; the project brief goes (Frank)
Frank's choices, asked up front (mockup `design/status-and-next.html`, approved after several rounds):
- **One card, two parts:** "Where this stands" (2–3 short bullets, written for others, ready to paste to a manager) and the suggested next action. Instead of AI status updates going to Review, the roadmap item became this card: shown where you clicked, copy from it, nothing saved.
- **Always written together**, whatever writes them: the new Write button, a daily briefing, or an import. Frank changed this from "button only" after the first mockup.
- **Tasks and projects.** Projects get one step for the project as a whole, and are written only on Write for now (Frank: "leave the project manual only").
- **Removed from the card at Frank's request:** Edit and Save as update; the "why" under the next action (the bullets cover it); the date, model and source line. Only an amber out-of-date note remains.
- **Basic:** Write is greyed out with "Select an AI model in Settings to use this feature", Settings as a link.
- **The project brief is removed.** Frank chose to drop it rather than keep both. Each existing brief is saved as a dated update when the app upgrades, so nothing is lost.
- **Decided while building:** Write isn't offered on done tasks; it refuses when there's nothing to go on; with Basic selected, an existing card still shows, with Refresh greyed out; old next actions keep their step with no bullets. Limits sent on Write (Notes 1,000, updates 1,500, Activity 20 lines, 40 open project tasks) were proposed in the mockup and not changed.

### 2026-11-05 · Task Activity log, and pushed-back dates in weekly Slipping (Frank)
Frank's choices, asked up front (mockup `design/task-activity.html`, approved):
- **Recorded:** created; status (Open, Waiting on whom, Done, Reopened); due date set, moved or removed; project; asked by; title; priority set or cleared by hand; follow-ups; AI priority changes added, replaced or removed. Not recorded: notes, subtasks, updates (they have their own window) and the score's daily recalculation.
- **Every line says who:** "by you", 'from “Import”, accepted in Review', or "by the AI, daily briefing" / 'import “X”'.
- **Weekly Slipping now includes pushed-back tasks** (Frank chose to add it now rather than wait for history): amber "Pushed back N days" with the moves and who; an overdue task that was also pushed says so. The reflection is sent them too.
- **Proposed in the mockup, approved:** one line per field when a save changes several; the newest 8 lines, then Show all; dates moved earlier or removed don't count as slipping; weeks before the log show overdue only.
- **Decided while building:** pushed back is net over the week (Nov 6 → Nov 11 → Nov 8 counts as 2 days); a task finished by the week's end isn't slipping; values are stored as they read then (names, not ids), so renaming a project doesn't rewrite history. History starts when this ships; older tasks show only when they were created. (They used to say "Changes before … weren't recorded"; Frank had it removed because it also showed on tasks with full logs, such as demo data.)

### 2026-11-05 · AI priority adjustment: ±15, applied at once, undoable; an AI rules page (Frank)
Frank's choices, asked up front (mockup `design/priority-adjustment.html`, approved):
- **Written as part of a daily briefing or an import**, like next actions. Never on its own; Basic makes none.
- **Applied right away**, shown on the priority card with its reason and a Remove link, rather than going to Review or only being shown. A score set by hand still wins.
- **At most ±15:** enough to reorder close tasks, not enough to bury an overdue one.
- **Proposed in the mockup, approved:** the card shows the sum ("54 + 10"); a ✦ marks adjusted scores in lists; with a score set by hand the change stays visible, greyed, as "Not used"; a removed change can come back with a later briefing or import.
- **Decided while building:** the AI gets the computed score and its current change separately, so it revises its change instead of stacking a new one. A later change replaces the old one and 0 clears it; a briefing or import that skips a task keeps its change (simpler and safer than clearing everything it was sent but didn't mention). Imports now send each open task's score, so every import prompt is slightly longer.
- **`docs/AI-RULES.md`** (Frank asked): every AI rule and limit on one scannable page, kept current in the same PR as any rule change. DECISIONS.md keeps the reasons.

### 2026-11-05 · Suggested next action: part of briefings and imports, card only (Frank)
Frank's choices, asked up front (mockup `design/next-action.html`, approved):
- **Written as part of a daily briefing or an import**, not on its own and with no Suggest button: the briefing writes one for each top priority, an import for each open task the item is about. Basic writes none (rules can't judge a next step).
- **Shown on the card only**, never in Review. It's advice that changes nothing, like the briefing itself, so it doesn't need accepting. An import writes them when it runs, even if the user later rejects that import's suggestions; tasks the import proposes to mark done get none.
- **One sentence plus why.** One per task; the newest replaces it. **Later (Nov 6):** the why was dropped when "Where this stands" joined the card.
- **Dismiss collapses it** to "Suggestion dismissed · Show" (Frank chose this over hiding it for good). A new suggestion shows again.
- **Out of date** (proposed in the mockup, approved): when the task has an update dated a later day than the suggestion, the card says so in amber instead of hiding it. Updates are dated by day, so a same-day update doesn't count.
- **Notes made taller** in the same change: about 6 lines. The earlier attempt (`.notes-inp`, Nov 4) never applied because `textarea.inp` is more specific.

### 2026-11-05 · Weekly review: live lists, saved weeks, a reflection on click (Frank)
Frank's choices, asked up front (mockup `design/weekly-review.html`, approved):
- **Weeks run Sunday to Saturday.** The current week shows Sunday to today and updates as he works; every week is kept so he can go back to any of them. Its own **Weekly tab** next to Today (G then V; W was taken by Waiting).
- **Four lists:** Completed, New, Slipping, Waiting on. **Slipping was overdue tasks only** at first. **Later the same day:** the Activity log added pushed-back due dates (see "Task Activity log").
- **The reflection is for the user alone**, not a report for others: a summary, Went well, Slipped, Focus next. The lists update on their own with no AI; the reflection is written only when the user clicks, and says when tasks changed since. Text only; nothing goes to Review.
- **Ended weeks are saved automatically** the first time the app runs after Saturday midnight, and never change after. The lists are rebuilt as they stood at Saturday midnight from task dates (a task finished on Sunday still counts as overdue that week), so opening the app a few days late doesn't change them much.
- **Weeks before this feature** show Completed and New (from task dates) and mark Slipping and Waiting on as not recorded (Frank: "Yes, partly"). A week the app wasn't opened at all the week after is saved the same way; this was in the mockup notes and Frank approved it.

**How it's built:** `weekly_meta.started_week` is set the first time the app runs with this version. Saved weeks are JSON in `weekly_reviews` with titles as they were. A week's reflection is in `weekly_reflections` (refreshing replaces it), with the ids of the tasks it was written from, to count what changed. Its AI requests are kept for the newest 5 weeks only (`weekly_ai_calls`), and Claude usage counts toward AI spending as "Weekly reflections". A waiting item finished after a saved week shows no day count for that week, because the wait start isn't kept once a task is done.

### 2026-11-05 · Qwen 3.8 27B added to the tested local models (Frank)
Benchmarked on the M5 MacBook Pro (32 GB), 15 cases, standard (GGUF, `-q4_K_M`) builds:

| Model | Found | Dates right | Rule breaks | Failed | Median per item |
|---|---|---|---|---|---|
| gpt-oss:20b | 64% | 50% | 0 | 0 | 29 s |
| qwen3.8:27b-q4_K_M | 75% | 83% | 1 | 2 | 149 s |
| qwen3.6:27b-q4_K_M | 42% | 50% | 0 | 6 | 178 s |
| qwen3.6:35b-a3b-q4_K_M | 44% | 67% | 1 | 3 | 26 s |

**Decided:** Qwen 3.8 27B is offered for download because it's the most accurate local model tested, and it may be practical on a more powerful computer. gpt-oss:20b stays the default because it's about five times faster here. Qwen 3.8's two failures and Qwen 3.6's ran past 5 minutes and were reported as "Couldn't reach Ollama", so they look like a time limit, not a crash; not yet looked into. Qwen 3.6 35B-A3B was fast but proposed many extra projects and ran away on 3 items. **Why the `-q4_K_M` tag:** on a Mac, the plain `qwen3.6:27b`, `qwen3.8:27b` and `qwen3.8:27b-mlx` tags are all MLX builds, and Ollama's MLX engine answers every fixed-format request with error 501 ("structured output is unavailable"). The app now explains that error instead of showing it raw. gpt-oss:20b's found rate varies run to run (64–67% today), and in one of today's runs it followed the vendor-email prompt injection; Review stays the safeguard.

### 2026-11-04 · AI spending: estimated Claude costs on their own screen (Frank)
Frank wants to see what Claude costs as usage grows, so he can trim what's sent (mockup `design/ai-spending.html`, approved after three rounds). **Frank's choices:**
- **Its own screen**, opened from an "AI spending · $X this month" button on the Claude provider in Settings, so Settings stays short. It shows this month, the last 30 days, the average import (with tokens sent per import), and tables by purpose and by model.
- **The prices used are listed** on the screen, with a note that they may have changed and a link to Anthropic's pricing page. Prices are built in, not looked up online.
- **Estimated costs in the AI logs** for imports and briefings. The model and cost sit at the right of each request's header so they're never cut off in the narrower History window.

**Why a separate `ai_usage` table:** the AI logs are pruned (5 runs per import, deleted with the import; briefing requests for the newest 5 only), so monthly totals would shrink. The migration fills `ai_usage` from the Claude requests already in the logs. Person and project briefs weren't logged at all before; they now report usage too.

### 2026-11-04 · Simpler task editor: Notes, Updates and Activity (Frank)
Frank found the task editor confusing (Notes, Task brief and Standing instructions overlapped, and "What the AI knows" claimed more than was sent). Mockup `design/task-editor-simplified.html`, approved after several rounds:
- **Notes are his own**; the AI never writes them. **Updates** replace the task brief and the old status updates: everything learned from imports (status updates and context, each dated with its source) plus anything he adds. Tasks now work like projects and people.
- **"History" is renamed "Updates"** on Projects and People too, because History clashed with the daily briefing's History. Each has a **Latest** card under the button (Frank asked for it everywhere). **Activity** keeps its name (Frank) and is a plain log: created and linked imports. **Later (Nov 5):** it records every change (see "Task Activity log").
- **Removed:** task standing instructions and "What the AI knows" (no AI read them), and the **In progress** status (nothing used it, and the AI couldn't set it; Frank). The "Suggested next action" placeholder stays (Frank).
- **The AI sees task updates.** Each open task sends its latest updates on imports, to match new items to the right task (Frank's choice; more work text goes to Anthropic when Claude is selected). **Whole updates only, up to 300 characters** (Frank chose 300 over a larger limit for now; 600 could be compared with `bench:ai` later). People and projects switched to whole updates too, so nothing is cut mid-sentence. The daily briefing reads Notes and Updates (Frank), and Updates on waiting items.
- **Migration (schema v11):** status updates become dated lines in each task's Updates, merged in date order with the old task brief; standing instructions become an undated "Standing instructions: …" line; In progress tasks become Open. The usual safety copy is taken first.

### 2026-11-04 · One model picker, AI providers set up in Settings, Basic replaces "Demo AI" (Frank)
Frank asked for a simpler way to choose the AI (mockup `design/ai-models-providers.html`, approved after two rounds). **Frank's choices:**
- **One Model picker** replaces Provider + Model. It lists whatever is set up: Basic, Claude Opus / Sonnet / Haiku 5.5 once a key is saved, and every model in Ollama as "Ollama <name>" (no "(local)"; the group header says where it runs). The same menu opens from the AI button at the bottom right, which used to jump to Settings.
- **AI providers** is where each one is set up. Claude: key, Save, Test connection. Ollama: found automatically; Install Ollama downloads and opens the official installer; Start Ollama starts an installed one; one model list shows each model as Not downloaded, Downloading or Downloaded, with a two-click Delete.
- **Only tested models are offered for download**, a curated list Frank vets (gpt-oss:20b at first; Qwen 3.8 27B added Nov 5). Models installed outside the app still show, marked Not tested.
- **"Demo AI" is now Basic** (it's real, not a demo), and Settings says it's simple rules, not actually AI.
- Icons are the Claude and Ollama marks from Simple Icons (CC0).

**Also decided:** if the chosen model becomes unusable, the app keeps the choice and shows it as unavailable rather than switching AI without asking. The installer only runs if its signature checks out, and nothing installs for a remote Ollama address. Settings fields are unchanged (`aiProvider`, `aiModel`, `localModel`), so nothing migrates.

### 2026-11-04 · Daily briefing: on click only, ready for a schedule later (Frank)
Frank's choices, asked up front (mockup `design/daily-briefing.html`, approved):
- **Only when the user clicks** (Write briefing, Refresh, or "Write briefing" in Ctrl+K). This settles the roadmap's pending decision for now. A schedule may be added later, so `BriefingService.write(trigger)` takes `'manual'` or `'scheduled'` and each briefing records it (`briefings.started_by`); a scheduler only needs a time setting that calls `write('scheduled')`. No keyboard shortcut (Frank).
- **Three sections:** Top priorities, Waiting-on nudges, New since last briefing, under a one-line summary. Overdue tasks aren't a section of their own: they lead Top priorities with a red "Overdue N days" tag and edge (Frank). Empty sections stay, with a line saying so, so the layout doesn't jump.
- **Full width** between the number cards and Focus (Frank chose this over the side column). No Import button and no "sends data to Anthropic" line on the card (Frank).
- **Text only:** the briefing changes nothing and adds nothing to Review.
- **2026-11-06 · Easier to scan (Frank):** the first version read as a wall of words. Top priorities became **Do next**, led by the suggested next step, one line per task with the task name, project color and a status tag after it (Frank chose this "next steps first" layout, in its compact form, over cards and expandable rows; `design/briefing-readability.html`). Every item is shown, even six or more, rather than "Show more". Waiting-on nudges became **Follow up** and New since last briefing **New**: a tag and a name each. Tags come from task data, not the AI, and the AI's notes move to hover. The prompt asks for shorter wording (summary under 20 words, notes and next steps under 10).
- **Items come from the database, not the AI.** The AI picks task ids from lists the app sends and writes the notes; `assembleBriefing` drops ids it made up or put in the wrong section, always lists every overdue task first (with a factual note if the AI skipped it), and lists everything new whether or not the AI wrote about it. The Review line is the app's own count.
- **Every briefing is kept**, with the titles as they were, so History reads the same later. Each is a few KB. The AI requests behind them (`briefing_ai_calls`, tens of KB each) are kept for the newest 5 only, like imports' AI log. History has an "AI log" button.

### 2026-11-03 · Worked examples for the local model: tried and dropped (Frank)
A made-up item with its correct answer was shown before each of the local model's split passes. On 15 benchmark cases (4 new, written before the examples and unlike them), gpt-oss:20b found 69% with and without examples. Examples helped with updates and context for existing tasks, projects and people (9 of 13 on the new cases, against 7), but dates got much worse (25% right, against 58%), extras rose from 5 to 8, and it missed new projects in two kickoffs. Likely cause: the long example pushes the calendar far from the real item. **Decided:** no examples. Repeating the calendar next to the item is an untested idea if this is revisited. Run-to-run differences of a few points are normal at this benchmark's size.

Claude on the same 15 cases, medium effort (rerun 2026-11-03): Opus 5.5 found 100% (dates 100%, about 6.5 s per item); Sonnet 5.5 100% (dates 100%, about 4 s, roughly half Opus's price); Haiku 5.5 97% (dates 92%, about 6 s). No Claude model broke a rule. Which provider to use stays Frank's call.

### 2026-11-03 · Archived projects can be found again; Projects and People save on switch (Frank)
- **Archived projects** were hidden everywhere with no way back. Projects now has an Active / Archived switch (mockup `design/projects-archived.html`, approved). An archived project opens as usual with an "Archived" note and **Unarchive**; changing Status in the form moves it between the lists too. They stay out of `projects.list`, so Tasks filters, the task editor and the AI still leave them out; `projects.listArchived` is only for this tab.
- **Auto-save:** Frank lost edits on Projects and People, which kept changes only until you switched away. They now save pending edits like the task editor (`useAutosave`): on picking another item, starting a new one, or changing tabs. An empty name isn't saved, and says so.

### 2026-11-03 · Waiting apart from Tasks, Done lists, search, People history (Frank)
Frank asked for these after using the app day to day. The mockup `design/lists-waiting-done-search.html` was approved.
- **Waiting is its own list.** Tasks shows open items only. Waiting is the same screen showing only waiting-on items, longest waiting first, with the same project filters and editor. "New waiting item" (or N on that tab) starts as Waiting on. Today still shows both, as before.
- **Done items:** an Open / Done switch on Tasks and Waiting, newest first, up to 200. Frank chose this over a separate tab or the Archive. Reopen puts an item back where it came from. To know which finished items were waiting on someone, `work_items.waited_on` (schema v9) records who, from the moment a waiting item is marked done. Items finished before this change count as tasks.
- **"No deadline or urgency signals" isn't shown in lists.** The score is unchanged; the text added nothing (`NO_SIGNALS`).
- **Search** on Tasks, Waiting, Projects and People, in the same toolbar spot, with / to jump to it. Tasks and Waiting search the database (title, notes, who it waits on); Projects (name, overview) and People (name, role, company, brief) filter the loaded list.
- **People history matches Projects:** the text box became a button and window. Saving a person no longer writes the history, so notes added in the window or from Review can't be overwritten. (Renamed Updates on Nov 4.)
- **New people start at 1 star**, both added by hand and proposed by the AI (was 3).

### 2026-11-03 · Quieter Review, and person context updates role and company (Frank)
After his first large mail import, Frank asked for three changes:
- **Titles stand apart from details:** titles are 14px semibold, details are smaller and grey and cut to two lines (hover for the rest), and info lines like "Due Fri · Asked by…" are lighter still.
- **No quotes in Review:** the supporting quote made a long queue too busy. It's still stored and shown in the AI log.
- **Person context fills in Role and Company:** a "Person context" suggestion can carry a role or company when the import states one that differs from People. Review shows it as "Role: old → new", Edit can change or clear it, and accepting saves it. If that's all it has, no empty context note is added.

### 2026-11-03 · Real data is never opened from inside Claude Desktop's sandbox (Frank)
**What happened:** Claude Desktop is a packaged (MSIX) Windows app. Programs started from it inherit its file redirection, so whatever they save under AppData quietly goes to `%LOCALAPPDATA%\Packages\Claude_…\LocalCache\Roaming\…`. The installed app, started from a Claude session, read and wrote that private copy. Frank's morning import (7 tasks, a project, his API key) was saved there, while the Start-menu app kept using the real folder. His data looked lost until the two folders were compared. The OneDrive backup folder isn't redirected, so its backups were real. Every check made from inside Claude also saw only the private copy, which misled the first diagnosis.

**Decided:** on startup, the installed app (real data only) writes a probe file to its data folder and checks whether it landed in any package's private copy (`findRedirectingPackage` in `paths.ts`). If it did, the app shows "Open Chief of Staff from the Start menu" and quits before touching the database. Dev and test runs, which use their own folders, are unaffected.

**For AI assistants:** don't launch the installed app from a Claude session to check real data, and don't read `%APPDATA%\Chief of Staff` from one and treat it as real. The OneDrive backups are the reliable view.

### 2026-11-03 · Outlook mail import (Frank)
Frank wants the app to read his mail since the last import, find action items and emails that need his reply, and track who owes him an answer from his sent mail. **Frank's choices** (asked up front; mockup `design/outlook-mail-import.html` approved):
- **Trigger:** a button only, no schedule.
- **Folders:** Inbox and all its subfolders, plus Sent Items.
- **Start:** the last finished import. The first run goes back 7 days, and he can pick 30 days or any date to go further while proving it out.
- **AI:** whichever provider is selected, as with other imports.
- **Skipped:** newsletters and mailing lists, automated senders, meeting invites and automatic replies. "Read anyway" overrides a skip.
- **Needs reply:** a task "Reply to <name>: <topic>", ranked like any task.
- **Sent mail:** a waiting-on item right away, counted from when he sent it. After 3 business days with no answer it shows "Follow up" on Waiting and climbs in priority. When the answer comes, Review offers "Reply arrived" to clear it.

**How it works:**
- **Reading Outlook:** a PowerShell script talks to classic Outlook over COM (Electron can't), writes JSON to a temp file, and is deleted afterwards. It only reads, apart from showing one message for "Open in Outlook". It never sends, moves or flags anything. It uses the running Outlook and says so if Outlook is closed, rather than starting it.
- **Two steps:** "Check Outlook" sends nothing to the AI. "Read" sends one conversation at a time in the background while the screen polls for progress. Stop finishes the current conversation, and the rest is offered next time. A stopped run doesn't move the start date.
- **One import per conversation:** received and sent messages are read together, oldest first, with quoted history removed (kept only under the first message, for context). On a week of Frank's real mail that cut the text sent from about 1.6 million to 390,000 characters. Each conversation is a normal import with its own AI log and Run again; Recent imports shows one row per mail import.
- **Never read twice:** every message read is recorded by its Internet message id (`mail_messages`), so going back further only adds older mail.
- **App rules over AI guesses:** if the user wrote the newest message, any "needs reply" is dropped (shown in the AI log), and a waiting-on starts at the time the user sent the ask.
- **A new suggestion kind**, `needs_reply`. "Reply arrived" is a "Looks done" on a waiting-on task from an email, relabeled in Review.

**A change from the mockup:** the mockup also skipped conversations where the user replied last. Those are now read, because they're exactly where the user's sent asks are, and only "needs reply" is suppressed.


### 2026-11-03 · Database versions 5–7 after parallel work
The project overview (PR 9) and the AI log (PR 10) were built in parallel, and both added schema version 5. Frank's Windows database had already applied the AI log as version 5, from an installed development build.
- **Resolution:**
  - The project columns, already on `main`, stay version 5.
  - The AI log becomes version 6, using `CREATE … IF NOT EXISTS`, so re-running it is harmless.
  - Version 7 is a repair step that adds any missing project or AI-log columns. Migrations can now be functions for steps like this.
- **Lesson:** when two branches both add a migration, the second one to merge renumbers and must handle databases that already ran the other branch's build.

### 2026-11-03 · AI log per import (Frank)
Frank wants to see the exact prompts sent to the AI and the exact responses, so he can debug imports.
- **Storage:** every request is recorded as sent, and every response as received. The SDK-added `parsed_output` is stripped, and helper functions drop out as they do on the wire. Records are tied to the import's extraction run, along with the app's keep/drop decisions and reasons.
- **Retention:** the newest 5 runs are kept per import, locally only.
- **Where it's shown:** an "AI log" page, opened from Import and Review, with tabs for Instructions, Message, Answer form, Response and Full request. The design was approved from a mockup.

### 2026-11-03 · Projects: hand-written overview, AI status brief, history in a window (Frank)
Frank asked for a project overview under the name, like the People brief, and a short AI-written status, with the full history out of the way behind a button (mockup `design/project-overview-brief.html`, approved after three rounds):
- **The overview** is one sentence (two at most) that the user writes, because it rarely changes, so there's no Regenerate. A pencil icon (or clicking the text) edits it. It's in the softer muted color and the name is bigger, so the two don't look alike, and it shows under each name in the list.
- **The project brief** was an AI status (where it stands, a "Next:" line, an "Open:" line) written on Regenerate and kept only on Keep. **Later:** removed on Nov 6 in favor of the "Where this stands" card; each brief was saved as a dated update.
- **The History button** opened a window with every dated note, newest first. **Later:** renamed Updates on Nov 4.
- **What imports read** changed from the first 400 characters of the brief box (the oldest notes) to the overview and the newest updates.

### 2026-11-03 · Data safety before full-time use (Frank)
Frank asked whether updates could lose his data before moving his work into the app. Three safeguards were added:
1. **Automatic safety copy before every schema upgrade.** If no copy can be made, the upgrade is refused.
2. **Dev and test runs use their own data and backup folders.** Previously, `npm run dev` would have opened the real database, and a dev instance could even prune the real OneDrive backups.
3. **Restore from backup in Settings.** It saves current data first, so a restore is always undoable.

Daily backups are now single self-contained files, and listing backups never writes to the backup folder. **Why:** an update bug should cost at most the changes since the safety copy, never everything. And an AI assistant running the app from source must never be able to touch real data.

### 2026-11-02 · People: company, filters, and a one-line brief apart from the context history (Frank)
Frank asked for a Company field, filters on the People list, and a one-sentence brief on who someone is, while keeping the full history (mockup `design/people-company-brief.html`, approved):
- **The brief** is plain text under the name with Edit and Regenerate. Regenerate shows the AI's sentence in place with Keep, Discard, and Try again; nothing changes until Keep. A "new notes since this brief" hint replaces automatic rewrites.
- **Filters:** Company (including "No company") and Open asks (tasks they asked for, plus tasks waiting on them, matched by name). Company sits above Role.
- **The AI fills in Company** for a new person only when the import states it.
- **Stored** as `people.brief` with who wrote it, when, and the history it was written from (to count new notes). The old summary became the history, so nothing was lost. (Renamed Updates on Nov 4.)
- **What imports read** changed from the first 200 characters of history (the oldest notes) to the one-line brief, or the newest 300 characters of history without one.

### 2026-11-02 · Local model: split passes and a calendar; Claude Opus as the yardstick
Frank asked for better local results even if slower. Benchmarked on the M5 MacBook Pro against Claude Opus 5.5 (8 cases, 19 expected suggestions, same scoring):

| Setup | Found | Dates right | Typical item | Long transcript |
|---|---|---|---|---|
| gpt-oss:20b before | 68% | 29% | 17 s | 42 s |
| + calendar in the prompt | 68% | 57% | 24 s | 37 s |
| + medium reasoning | 84% | 71% | 95 s | 137 s |
| **+ split passes (default)** | **84%** | **86%** | **40 s** | **67 s** |
| + split passes and medium reasoning | 89% | 86% | 124 s | 173 s |
| Claude Opus 5.5 | 100% | 100% | 7 s | 18 s |

**Decided:** every import prompt includes a three-week calendar (helps Claude too), and the local provider defaults to split passes at low reasoning: tasks, then projects/people/context, then a short pass that links new tasks to new projects and people. Medium reasoning is still an `OllamaOptions` setting for the benchmark. A "Thorough" choice in Settings was added, then removed at Frank's request (2026-11-03): one more suggestion in 19 wasn't worth three times the wait. No local setup broke a rule. "Must not" benchmark checks now look at titles only, because Opus's details mentioned other people's work and were wrongly flagged.

### 2026-11-02 · AI proposes new projects and people, and links tasks to them (Frank)
Two new suggestion kinds, `new_project` and `new_person`, plus clearer instructions for context (brief) updates, which Review now labels "Project context" and "Person context". **Frank's choices:** projects only for named initiatives with their own goal or several pieces of work; people only if they ask Frank for something, he's waiting on them, or they own work he cares about; new people always start at 3 stars (the AI never guesses weight; **later** 1 star, Nov 3); and a task linked to a new project or person creates it when accepted, while rejecting the project or person just removes the link. Anything already in Projects or People, and Frank himself, is never proposed. Links are stored as suggestion ids (`projectSuggestionId`, `requesterSuggestionId`, `waitingOnSuggestionId`) and swapped for real ids when decided. **Benchmark (gpt-oss:20b):** finds new projects and people, but rarely links tasks to them on its own; Frank can link them in Edit. Moving the prompt-injection rule to the top was needed to keep it ignoring injected instructions with the longer prompt.

### 2026-11-02 · Local models through Ollama, default gpt-oss:20b
A third provider runs a model on the computer through Ollama's HTTP API, so nothing leaves the machine. It uses plain `fetch` (no new dependency), Ollama's JSON-schema constrained output, a context window sized to each prompt (Ollama's default silently drops the start of long prompts), and the shared validation. **Why gpt-oss:20b:** on Frank's MacBook Pro (M5, 32 GB) it found 85% of expected suggestions with no rule breaks, at about 17 s per item and 12.7 GB of memory. qwen3:8b was as fast but followed a prompt injection and proposed duplicates; qwen3:30b returns empty answers with thinking off. gpt-oss can't turn thinking off and thinks at length if sent `false`, so it gets `think: "low"`.

### 2026-11-02 · Refusal fallback on for Claude extraction
On Opus 5.5 and Sonnet 5.5, extraction requests send `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`). If Claude's safety classifier declines, the API reruns the request on a fallback model instead of failing. This follows Anthropic's guidance. Frank was told; it's easy to remove.

### 2026-11-02 · Demo AI is the default provider
A local, rule-based provider ships so the import and review flow works and can be tested without an API key or any data leaving the PC. Claude is used only when the user selects it and stores a key. **Why:** the key and the employer's data policy were still pending. (Renamed Basic on Nov 4.)

### 2026-11-02 · Claude model default: Opus 5.5
`claude-opus-5-5` is the default, at medium effort, with Zod structured outputs through `client.beta.messages.parse`. Sonnet 5.5 and Haiku 5.5 can be chosen in Settings. Cost tradeoffs are Frank's decision.

### 2026-11-02 · API key in OS-encrypted storage
Electron `safeStorage` (Windows DPAPI, macOS Keychain) in `secrets.json`. The key is never shown in the UI or written in plain text.

### 2026-11-02 · Task detail is a resizable 50/50 split, not a pop-up (Frank)
List on the left, task on the right, with a draggable divider and a 360px minimum per pane, so the list can scroll while a task is open. The same pattern is used for Projects and People. Edits save automatically when switching tasks.

### 2026-11-02 · Design direction B (Frank)
Sharp and keyboard-first (inspired by Linear and Superhuman): top tabs, a Ctrl+K palette, dense rows with scores, and light, dark or follow-system themes. Chosen from three mocked-up directions because the WinUI version "looked too much like a Microsoft app". The prototype is `design/prototype-direction-b.html`.

### 2026-11-02 · Electron + React + TypeScript instead of WinUI 3 / .NET 10 (Frank)
**Why:**
- full control over the look
- Mac support
- one language for the UI and back end
- the official Anthropic TypeScript SDK

Chosen over Tauri with a .NET back end. Milestone 1 was ported, and the .NET code remains in git history at commit `0d92947`.

### 2026-11-02 · SQLite through built-in `node:sqlite`
Electron 45's Node 24 includes `node:sqlite` with the online `backup()` API. That avoids native modules like better-sqlite3, so there's nothing to rebuild per Electron version or OS.

### 2026-11-02 · Local database, OneDrive backups
The live database stays in app data, not a synced folder, to avoid corruption from sync. A daily snapshot goes to OneDrive and the last 30 are kept.

### 2026-11-02 · Priority score is deterministic and explainable
A 0–100 score combines due date, the requester's weight (1–5 stars), and staleness and follow-ups, with weights adjustable in Settings. Every score shows its top reasons, and a manual override always wins. (The AI adjustment came on Nov 5, limited to ±15 with a reason.)

### 2026-11-02 · Context briefs for projects, tasks and people (Frank)
**Why:** Frank doesn't want to re-explain context to the AI. Each brief has a summary (now called Updates) and standing instructions (projects and people only since Nov 4), and AI requests include the relevant ones. AI-proposed updates go through Review.

### 2026-11-02 · Optional projects; no label for one-off tasks (Frank)
Tasks don't need a project. Tasks with no project show no label and a neutral stripe.

### 2026-11-02 · Pluggable connectors; no IT dependency for v1
The M365 Copilot Chat API, Meeting Insights and Graph need an Entra app registration, a Copilot license, and IT approval. So v1 starts with paste and import plus Claude, and the Copilot and Graph connectors come later.
