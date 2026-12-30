import { z } from 'zod'
import type { BriefingItem } from '@shared/types'
import { AiError } from './provider'
import { cleanNextActions, type NextActionDraft } from '../services/next-actions'
import { cleanAdjustments, type AdjustmentDraft } from '../services/priority-adjustments'
import { aiChangeText } from './context'
import { BRIEFING_NOTES_CHARS, MAX_PRIORITIES } from './limits'
import { BRIEFING_ASK, BRIEFING_FIELDS as F, briefingSystem } from './prompts'
import { PriorityChangeSchema, StatusBulletsSchema } from './schema'

/** An open task the briefing may pick as a top priority. */
export interface BriefingTask {
  id: number
  title: string
  project: string | null
  /** The project's color, kept on the briefing item for the card (not sent to the AI). */
  projectColor?: string | null
  requester: string | null
  /** 'YYYY-MM-DD' or null. */
  due: string | null
  /** Days past due, or null if not overdue. */
  overdueDays: number | null
  /** The app's computed score, before any AI change. */
  priority: number
  /** The AI's current change to that score, if any (a score set by hand still wins). */
  aiChange: { delta: number; reason: string } | null
  /** The priority engine's one-line reason, e.g. "Due today · requested by Dana Lee". */
  reason: string | null
  notes: string | null
  /** The task's latest updates, newest first, whole ones only (see recentNotes). */
  updates: string[]
}

/** Everything the AI knows when it writes a briefing. Built by BriefingService from the database. */
export interface BriefingInput {
  userName: string
  /** 'YYYY-MM-DD'. */
  today: string
  /** e.g. "Wednesday". */
  weekday: string
  tasks: BriefingTask[]
}

const Pick = z.object({
  task_id: z.number().int().describe(F.task_id),
  note: z.string().describe(F.note),
})

const PriorityPick = Pick.extend({
  next_action: z.string().describe(F.next_action),
  next_status: StatusBulletsSchema,
})

export const BriefingSchema = z.object({
  summary: z.string().describe(F.summary),
  priorities: z.array(PriorityPick).describe(F.priorities),
  priority_changes: z.array(PriorityChangeSchema).describe(F.priority_changes),
})
export type RawBriefing = z.infer<typeof BriefingSchema>

/** The briefing's limits live in limits.ts; re-exported here for callers and tests. */
export { MAX_PRIORITIES }

export function buildBriefingPrompt(input: BriefingInput): { system: string; user: string } {
  const me = input.userName
  const first = me.split(/\s+/)[0]
  const system = briefingSystem({ me, first, weekday: input.weekday, today: input.today })

  const fence = (tag: string, text: string) => text.replace(new RegExp(`</?${tag}`, 'gi'), `[${tag}`)
  const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)
  const task = (t: BriefingTask) =>
    [
      `[${t.id}] ${t.title}`,
      t.project && `project: ${t.project}`,
      t.requester && `asked by: ${t.requester}`,
      t.due && `due ${t.due}${t.overdueDays ? ` (OVERDUE by ${t.overdueDays} day${t.overdueDays === 1 ? '' : 's'})` : ''}`,
      `priority ${t.priority}${t.reason ? ` (${t.reason})` : ''}${aiChangeText(t.aiChange)}`,
      t.notes && `notes: ${clip(t.notes.replace(/\s+/g, ' ').trim(), BRIEFING_NOTES_CHARS)}`,
      t.updates.length > 0 && `updates: ${t.updates.join(' | ')}`,
    ]
      .filter(Boolean)
      .join(' · ')
  const list = <T>(items: T[], line: (x: T) => string) => (items.length ? items.map(line).join('\n') : '(none)')

  const user = `<open_tasks>
${fence('open_tasks', list(input.tasks, task))}
</open_tasks>

${BRIEFING_ASK}`
  return { system, user }
}

const tidy = (s: string, max = 300) => {
  const t = s.replace(/\s+/g, ' ').trim()
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t
}

/** 'YYYY-MM-DD' as people read it: "Tue, Nov 3". */
export const dueLabel = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(y!, m! - 1, d!).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

/**
 * Turns the AI's answer into the briefing: a summary and Do next. Items come only from the tasks
 * that were sent: an id the AI made up is dropped. Every overdue task is listed first in Do next,
 * even if the AI left it out.
 */
export function assembleBriefing(
  input: BriefingInput,
  raw: RawBriefing,
): { summary: string; priorities: BriefingItem[]; nextActions: NextActionDraft[]; adjustments: AdjustmentDraft[] } {
  const summary = tidy(raw.summary, 400)
  if (!summary) throw new AiError("The AI didn't write a briefing. Try again.")

  const tasks = new Map(input.tasks.map((t) => [t.id, t]))
  const picked = new Map<number, string>()
  for (const p of raw.priorities) if (tasks.has(p.task_id) && !picked.has(p.task_id)) picked.set(p.task_id, tidy(p.note))
  const next = new Map(cleanNextActions(raw.priorities.map((p) => ({ task_id: p.task_id, action: p.next_action, status: p.next_status })), new Set(tasks.keys())).map((n) => [n.taskId, n]))
  const item = (t: BriefingTask, note: string): BriefingItem => ({
    taskId: t.id, title: t.title, who: null, note, overdueDays: t.overdueDays, kind: 'task',
    nextAction: next.get(t.id)?.action ?? null, due: t.due, projectColor: t.projectColor ?? null,
  })
  const overdue = input.tasks
    .filter((t) => t.overdueDays)
    .sort((a, b) => b.overdueDays! - a.overdueDays! || b.priority - a.priority)
    .map((t) => item(t, picked.get(t.id) || `Was due ${dueLabel(t.due!)}.`))
  const others = [...picked]
    .map(([id]) => tasks.get(id)!)
    .filter((t) => !t.overdueDays)
    .slice(0, Math.max(0, MAX_PRIORITIES - overdue.length))
    .map((t) => item(t, picked.get(t.id) || t.reason || ''))

  const priorities = [...overdue, ...others]
  // Next actions are kept only for the tasks the briefing lists.
  const nextActions = priorities.flatMap((p) => (p.taskId != null && next.has(p.taskId) ? [next.get(p.taskId)!] : []))
  // Priority changes may be for any open task the briefing was sent, listed or not.
  const adjustments = cleanAdjustments(raw.priority_changes, new Set(tasks.keys()))
  return { summary, priorities, nextActions, adjustments }
}

/** A rule-based briefing for Basic (the demo provider): overdue and highest-priority tasks. */
export function demoBriefing(input: BriefingInput): RawBriefing {
  const overdue = input.tasks.filter((t) => t.overdueDays)
  const dueToday = input.tasks.filter((t) => t.due === input.today)
  const top = [...overdue, ...input.tasks.filter((t) => !t.overdueDays)].slice(0, Math.max(4, overdue.length))
  const parts = [
    overdue.length && `${overdue.length} task${overdue.length === 1 ? ' is' : 's are'} overdue`,
    dueToday.length && `${dueToday.length} ${dueToday.length === 1 ? 'is' : 'are'} due today`,
  ].filter(Boolean) as string[]
  const summary = parts.length
    ? `${parts.join(' and ')}.`.replace(/^./, (c) => c.toUpperCase())
    : 'A quiet day: nothing is due or overdue.'
  return {
    summary,
    // Basic follows simple rules and can't judge a next step, so it suggests none.
    priorities: top.map((t) => ({ task_id: t.id, note: t.overdueDays ? `Was due ${dueLabel(t.due!)}.` : (t.reason ?? ''), next_action: '', next_status: [] })),
    priority_changes: [],
  }
}
