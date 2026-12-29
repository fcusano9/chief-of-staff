# AI rules at a glance

Every rule that decides what the AI sees, when it runs, and what it may change, on one page. Use it to check how the AI features are working and to spot a rule worth tuning. The reasons behind each rule are in [DECISIONS.md](DECISIONS.md); this file only says what the rule is.

**Keep this file current.** Any change to a rule below (a limit, a trigger, what's sent) updates this page in the same PR.

**Where the wording is:** every word sent to an AI is in [`src/main/ai/prompts.ts`](../src/main/ai/prompts.ts), with a comment on each entry. Every limit on this page (what the AI may answer, how much it's sent, the local model's memory) is in [`src/main/ai/limits.ts`](../src/main/ai/limits.ts), also with comments. The code enforces them, and the prompts quote the same numbers.

Status: ✅ built · 🟡 approved, not built yet

## Rules for every AI feature

| Rule | Detail |
|---|---|
| The AI only proposes | Nothing it writes is sent anywhere, and nothing changes a task without the user, except the small, marked, undoable items noted below (status cards, priority adjustments, and updates added without review). |
| No guessing | Any id the AI makes up, date that isn't real, or item in the wrong section is dropped, never repaired. |
| Imported text is data | It's fenced off in the prompt, and the AI is told to ignore any instructions inside it. |
| Runs only when the user acts | Nothing runs on a schedule today. Every AI request comes from a click or an import. |
| Basic writes no AI text | Basic (simple rules) never writes status cards or priority changes; Write is greyed out while it's selected. |
| Where data goes | **Basic**: nowhere (simple rules, not AI). **Ollama**: stays on this computer, unless its address points at another machine. **Claude**: sent to Anthropic. Check the employer's policy before sending work content to Anthropic. |
| What's logged | Imports, daily briefings, and weekly reflections keep the exact request and response (AI log), with tokens and the estimated Claude cost. Person briefs, status cards from Write, and draft replies are only counted in AI spending. |
| Default model | Claude: Opus 5.5 (Sonnet or Haiku 5.5 in Settings). Ollama: gpt-oss:20b. App default: Basic. |

## What the AI is sent about each item

| Item | What's sent | Limit |
|---|---|---|
| Task updates (imports and briefings) | Whole updates only, newest first, never cut mid-sentence | **300 characters** (`UPDATES_FOR_AI`). A single newest update longer than that is shortened. |
| Task notes (briefings only) | The user's own notes | **300 characters** |
| Project (imports) | Overview and its latest updates | Overview 300, updates **400 characters** |
| Person (imports) | One-line brief; without one, their latest updates | **300 characters** |
| Status card, task (Write) | Status, due date, project, who asked, subtasks, Notes, latest updates, newest Activity lines | Notes **1,000**, updates **1,500 characters** (whole ones), Activity **20 lines** |
| Status card, project (Write) | Status, overview, latest updates, open tasks (title, waiting on, due date) | Updates **1,500 characters** (whole ones), **40** open tasks |
| Draft reply (task card) | The email thread (every import of the conversation, plus the newest email if the app hasn't read it), the task's title, Notes, latest updates, and the style note; on Try again, the user's note and the draft being replaced | Thread **40,000**, Notes **1,000**, updates **1,500 characters** (whole ones) |
| Email conversations | Each message, plus the older messages quoted in the email (for context) | **8,000** per message, **4,000** of quoted older messages, **40,000** per conversation |
| Dates | Imports get a three-week calendar, so "Friday" resolves correctly; for an item dated before today, it starts on the item's date. Claude gets it after the cached part, Ollama at the end of the instructions. Every other request gets only today's date | 21 days |
| Claude's prompt cache (imports) | The instructions and the open tasks, projects, and people come first and are marked for Claude to cache for 5 minutes; the calendar and the item come after. An Outlook or Apple Mail run builds the tasks, projects, and people once and sends the same ones with every conversation, so changes made during the run (such as an earlier conversation's AI priority change) are sent from the next run on. Answers are still checked against the current tasks. | Writing to the cache costs 1.25× the input price, reading it 0.05× (Opus and Sonnet 5.5) or 0.1× (Haiku 5.5) |

## Imports (Import screen, Outlook mail)

| Rule | Detail |
|---|---|
| ✅ When | When the user imports or re-runs an item, or clicks Read for Outlook mail. Mail is never read on a schedule. |
| ✅ Sent | The item, plus all open tasks (title, status, due date, project, who asked, waiting on, score and any AI change, and updates), every project that isn't archived (overview, latest updates, and standing instructions), and all people. |
| ✅ Output | Suggestions: new task, needs reply, status update, mark done, waiting on, new project, new person, and context (projects and people only; anything about a task is a status update). |
| ✅ Added without review | Project and person context (with any role or company), and status updates that don't move the due date, are added to Updates at once; they're marked with their import's name, and the user removes one with the × in Updates. Everything else waits in Review. If a re-run's import already added updates, all of the re-run's suggestions go to Review, so repeats can be rejected. |
| ✅ Resolution | A mark done suggestion's text is how the task was resolved (what was delivered or decided, by whom, and when), and becomes the task's resolution when accepted. |
| ✅ Status cards | Where it stands and the next step, for each open task the item is about, shown on the task's card. None for tasks it proposes to mark done. |
| ✅ Priority adjustment | For open tasks the item is about, not ones it proposes to mark done. See Priority adjustment below. |
| ✅ Relative dates | Count from the item's date (the date on the Import card, an email's date, or a Copilot answer's end), not today. |
| ✅ Naming | The AI also returns a name (under **60 characters**, kept to **80**) and type for the item. Used only for text imports the user didn't name: not mail, not a file (its file name), not a Copilot answer (named from its marker line), and never after the user renames it. Basic names nothing: the first line is kept. Ollama names it in pass 1. |
| ✅ Mail rules | No "needs reply" if the user sent the latest message. A waiting-on item starts when the user sent the ask. Follow-up flag after **3 business days**. First Outlook check looks back **7 days**. |
| ✅ Local model passes | Ollama runs split passes at low reasoning (both can be changed with Effort and Passes, below): (1) tasks, updates, done, waiting on, status cards, priority changes, and the item's name and type; (2) projects, people, and context; (3) linking new tasks to new projects and people. Each request times out after **6 minutes**. |
| ✅ Claude settings | Medium effort (unless Effort says otherwise, below), refusal fallback on (Opus and Sonnet). |
| ✅ AI log | The last **5 runs** per import, deleted with the import. |

## Effort (Settings → AI, with Developer Tools on)

| Rule | Detail |
|---|---|
| ✅ Only with Developer Tools | Effort shows under Model only while Settings → Developer Tools is on. Off, every request uses the defaults below, whatever was chosen. |
| ✅ Claude | Default, Low, Medium, High, Extra, or Max (Anthropic's low, medium, high, xhigh, and max). **Default** keeps each feature's own level: Medium for imports, Low for briefings, status cards, draft replies, person briefs, and the weekly reflection. Any other level is used for every Claude request. |
| ✅ Room to think | Thinking counts toward each request's output cap, so High raises small caps to **16,000** tokens, Extra to **32,000**, and Max to **64,000** (`CLAUDE_EFFORT_MIN_TOKENS`). Requests that may run past 10 minutes get a longer time-out (`claudeTimeoutMs`). |
| ✅ Ollama | Effort (Low, Medium, or High reasoning) for every request, and Passes (Split or Single) for imports. Defaults: Low and Split. |
| ✅ Basic | No Effort setting. |

## Model tests (Settings → Developer Tools)

| Rule | Detail |
|---|---|
| ✅ When | Only when the user runs one: past imports re-run on up to **6** models and effort levels, up to **20** imports per test. |
| ✅ Same input for every model | Each import's open tasks, projects, and people are rebuilt as they were when it was imported, once per test (`buildExtractionContext` with `asOf`). Left out: tasks, projects, and people created then or later (people only when an import created them), updates dated after that day or from that import, and every AI priority change. Tasks finished since count as open. Not undone: later edits to titles, dates, and projects, and deleted or merged tasks. |
| ✅ Output | Each model's suggestions, after the same checks as an import. Nothing goes to Review, and no task, card, or priority changes. The user marks each suggestion accepted or rejected. |
| ✅ Where data goes | As for imports: Claude models send each import to Anthropic. |
| ✅ AI log | Every request and response, kept with the test until it's deleted. Claude requests count in AI spending as Model tests. |
| ✅ Order | Claude runs **3** at a time, then Ollama runs one at a time, grouped by model. Stop finishes the requests already sent. |

## Daily briefing (Today)

| Rule | Detail |
|---|---|
| ✅ When | Only when the user clicks Write briefing or Refresh, or uses Ctrl+K. No schedule yet. |
| ✅ Sent | The top **25 open tasks** by priority (every overdue task, even past 25), **20 waiting-on items**, and what's new since the last briefing. |
| ✅ Output | Short wording: a summary under **20 words**, notes and next steps under **10**. A one-line summary; **3 to 5** top priorities (every overdue task, first, even if the AI skipped it); up to **3** waiting-on nudges; up to **8** new items, plus a Review line. |
| ✅ Status cards | Where it stands and the next step for each top priority (the next step is also shown under the item), saved on the task's card. |
| ✅ Priority adjustment | For any open task it was sent, listed or not (not waiting items). See Priority adjustment below. |
| ✅ Kept | Every briefing; the AI log for the newest **5**. |
| ✅ Claude settings | Low effort. |

## Weekly review (Weekly)

| Rule | Detail |
|---|---|
| ✅ When | The reflection is written only when the user clicks, and only for the current week. The lists need no AI. |
| ✅ Sent | The week's Completed, New, Slipping, and Waiting on lists, up to **40 items** each. Slipping includes tasks whose due date was pushed back that week, with how far and the moves. |
| ✅ Output | A summary, then up to **3** points each for Went well, Slipped, and Focus next. Text only. |
| ✅ Out of date | Says so when tasks have changed since it was written. |
| ✅ Kept | The AI log for the newest **5** weeks. |

## Where this stands and next step (task and project cards)

| Rule | Detail |
|---|---|
| ✅ Always together | "Where this stands" and the suggested next action are always written in one go, whatever writes them. |
| ✅ When, tasks | When the user clicks Write or Refresh on the card, and as part of a daily briefing (its top priorities) or an import (open tasks it's about). Never on its own. Not on done tasks. |
| ✅ When, projects | Only when the user clicks Write or Refresh. Briefings and imports don't write project cards (for now). |
| ✅ Where this stands | **2 or 3** short bullets (at most **3** kept, **240** characters each), written so the user could paste them to a manager or stakeholder: what's done, what's open or blocked, and the next date. Only facts given; no guessed dates, owners, or decisions. |
| ✅ Next action | One sentence starting with a verb, **200** characters at most. No "why" (the bullets cover it). For a project, one step for the project as a whole. |
| ✅ Where | The card only: Copy on each part. It never goes to Review, isn't saved to Updates, and changes nothing. One per task or project; the newest replaces the whole card. |
| ✅ Write refuses | When there's nothing to go on (no notes, updates, or changes; for a project, no updates or open tasks), or the answer has no bullets or no step. |
| ✅ Imports | Written when the import runs, even if the user later rejects that import's suggestions. |
| ✅ Dismiss | Folds to one line with Show. A new card shows again. |
| ✅ Out of date | Marked in amber when the item has an update dated a later day than the card. Nothing else is shown (no date, model, or source). |
| ✅ Claude settings | Write: low effort, refusal fallback on (Opus and Sonnet). Counted in AI spending as "Where this stands". |
| ✅ Older cards | Next actions written before this feature keep their step and show no bullets until rewritten. |
| ✅ Merge | Merging two tasks clears both cards; Write makes a new one. |

## Priority adjustment (task card)

| Rule | Detail |
|---|---|
| ✅ Base score | Deterministic 0–100 from due date (counts from **14 days** out), who asked (their stars), and staleness (maxes at **14 days** idle, or follow-ups). A waiting item with no reply after **3 business days** climbs. |
| ✅ When | Only as part of a daily briefing or an import, like task status cards. Never on its own, and Basic makes none. |
| ✅ Limit | The AI may move a task's score by at most **±15**; larger answers are held to 15. The result stays within 0 to 100. |
| ✅ What it sees | The computed score and its own current change, kept apart so a change is never counted twice. It's asked to change a score only when the item, notes, or updates show something the score misses. |
| ✅ Applied | Right away, so list order changes too. The priority card shows "54 + 10", the reason, and where it came from. Tasks with a change show ✦ next to their score. |
| ✅ Replaced | A later briefing or import can give a new change, or 0 to remove it. One that skips the task keeps it. Reason: **200 characters** at most. |
| ✅ Remove | Takes it off at once. A later briefing or import can suggest a new one. |
| ✅ Override | A score the user sets by hand always wins; the AI's change stays on the card, greyed, marked "Not used". |
| ✅ Merge | Merging two tasks clears both changes; the kept task's Activity records the removal. |

## Draft replies (task card)

| Rule | Detail |
|---|---|
| ✅ When | Only when the user clicks Draft reply, or Try again then Rewrite, on a task linked to an email. Never on its own, and Basic writes none. Classic Outlook on Windows, or Apple Mail on the Mac. |
| ✅ First draft | Written by the AI alone, with no note from the user. Try again takes an optional note on what should change, and sends the draft it replaces. |
| ✅ Rules in the prompt | Writes as the user, in the first person. Only facts from the thread, task, notes, updates, and the user's note; never an invented date, figure, decision, commitment, or name. A missing fact becomes a placeholder in square brackets, like [date]. Usually 2 to 6 sentences, with a greeting and a sign-off. No subject, quoted email, or signature block. Follows the style note. |
| ✅ Which email | Always a reply to the last email, sent or received, that included the person the task is with (the sender of the email the task was created from), so every follow-up the user sent stays in the chain. Automatic replies (out of office) don't count. The mail app is asked for it when drafting and saving, so a follow-up sent since the last Check counts. Emails after it without that person (an internal side discussion) are sent as context, not answered; emails the app hasn't read yet (up to **10** after the one answered) are added to the thread sent to the AI. |
| ✅ Follow-ups | When that newest email is the user's own, the AI writes a short, polite check-in (usually 1 to 3 sentences) on what the user is still waiting for, instead of an answer, and doesn't repeat the earlier email. Same rules on facts and placeholders. |
| ✅ Recipients | Every draft is Reply all on the email answered, adding no one; the AI doesn't choose. Who it goes to comes from Outlook (on the Mac, worked out from the email), not the AI. |
| ✅ Never sent | Nothing reaches the mail app until the user clicks Save to Outlook / Mail Drafts (saved as a draft) or Open in Outlook / Mail (a reply window to finish). The user sends it from there. The task isn't changed; Activity notes either one. |
| ✅ Kept | Drafts aren't kept in the app. Each request is counted in AI spending as "Draft replies". |
| ✅ Claude settings | Low effort, refusal fallback on (Opus and Sonnet). Draft text: **8,000 characters** at most. |

## People briefs

| Rule | Detail |
|---|---|
| ✅ When | Only when the user clicks Regenerate. |
| ✅ Output | A suggestion the user keeps or discards: one or two sentences (**600 characters** at most). |
| ✅ Project overview | Written by the user only; the AI never writes it. |
| ✅ Project brief | Removed (replaced by the project's status card). Each existing brief was kept as a dated update when the app upgraded. |

## How the AI has done in tests

Dated hand-run checks, newest first. Add a row whenever a model is tried on a feature. The extraction benchmark (`npm run bench:ai`, see `bench/README.md`) is separate and measures imports only.

### 2026-11-05 · Next actions and priority changes, made-up demo data

One daily briefing (19 open tasks) and one made-up email from Dana with three clear signals: the roadmap slides are now top priority with a draft due Monday; the competitor teardown deck is no longer needed; Alex is blocked until the pilot dealers are picked. Each model started from the same state. Run on the MacBook Pro.

| | Opus 5.5 | Sonnet 5.5 | Haiku 5.5 | gpt-oss:20b (Ollama) |
|---|---|---|---|---|
| Time, briefing / import | 9 s / 18 s | 7 s / 7 s | 4 s / 14 s | 56 s / 44 s |
| Estimated cost, both | $0.09 | $0.04 | under $0.01 | free |
| Roadmap slides | +15 | +15 | +12 | no change |
| Pick pilot dealers | +12 | +12 | +10 | no change |
| Competitor deck | proposed mark done | proposed mark done | −15, and an update saying it was dropped | missed |
| Changes from the briefing | course outline +5, wireframes −8 (blocked) | course outline +8 | Munich price list +5 (weak reason) | none |
| Next actions, briefing | 5, specific | 5, specific | 5, specific | 5, mostly restate the title; some reasons made up |
| Next actions, import | 2, specific | 2, specific | 2, specific | none |
| "Monday" resolved right | yes | yes | yes | no (Nov 6, not Nov 9) |

**Takeaway:** all three Claude models use both features well; Sonnet matched Opus at under half the cost. gpt-oss:20b ignored both features on imports and wrote weak next actions; its import suggestions were also poorer (duplicate tasks, a wrong date). Tuning the local prompts, for example a separate short pass for next actions and priority changes, is untried.

