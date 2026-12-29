import { createHash } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { DEFAULT_SETTINGS, SOURCE_KIND_LABELS, type AiRun, type ImportRequest, type ImportResult, type SourceItem, type SourceKind } from '@shared/types'
import { buildExtractionContext, type ExtractionContext } from '../ai/context'
import type { AiProvider } from '../ai/provider'
import { validateSuggestions, type DroppedSuggestion, type SuggestionDraft } from '../ai/schema'
import { nowIso, transaction } from '../db'
import { AiLogService } from './ai-log'
import { cleanNextActions, NextActionService } from './next-actions'
import { cleanAdjustments, PriorityAdjustmentService } from './priority-adjustments'
import { CopilotService, parseMarker } from './copilot'
import { BriefService, PersonService, ProjectService } from './directory'
import { SuggestionService } from './suggestions'
import { TaskService } from './tasks'

/** Removes WEBVTT/SRT timing lines and cue numbers so transcripts read as plain text. */
export function cleanTranscript(text: string): string {
  if (!/^\s*WEBVTT/i.test(text) && !/^\s*\d+\s*\r?\n\d{2}:\d{2}:\d{2}[,.]\d{3} -->/.test(text)) return text
  return text
    .split(/\r?\n/)
    .filter((l) => !/^\s*WEBVTT/i.test(l) && !/-->/.test(l) && !/^\s*\d+\s*$/.test(l) && !/^\s*(NOTE|STYLE)\b/.test(l))
    .map((l) => l.replace(/<v ([^>]+)>/g, '$1: ').replace(/<\/?[^>]+>/g, '').trim())
    .filter(Boolean)
    .join('\n')
}

/** Hash of the content with whitespace normalized, so re-pasting the same text is caught. */
export const contentHash = (content: string) => createHash('sha256').update(content.replace(/\s+/g, ' ').trim().toLowerCase()).digest('hex')

const SOURCE_SELECT = `
  SELECT s.id, s.kind, s.title, s.from_name, s.occurred_at, s.imported_at, s.extracted_at, s.extracted_by, s.extract_error,
         LENGTH(s.content) AS length, s.mail_meta IS NOT NULL AS from_outlook,
         (SELECT COUNT(*) FROM suggestions g WHERE g.source_id = s.id AND g.status = 'pending') AS pending_count,
         (SELECT COUNT(*) FROM suggestions g WHERE g.source_id = s.id AND g.status <> 'auto') AS total_count,
         (SELECT COUNT(*) FROM suggestions g WHERE g.source_id = s.id AND g.status = 'auto') AS auto_count
  FROM source_items s`

function toSource(r: Record<string, unknown>, estimatedCost: number | null): SourceItem {
  return {
    id: Number(r.id),
    kind: r.kind as SourceKind,
    title: String(r.title),
    fromName: (r.from_name as string) ?? null,
    occurredAt: String(r.occurred_at),
    importedAt: String(r.imported_at),
    extractedAt: (r.extracted_at as string) ?? null,
    extractedBy: (r.extracted_by as string) ?? null,
    extractError: (r.extract_error as string) ?? null,
    length: Number(r.length),
    pendingCount: Number(r.pending_count),
    totalSuggestions: Number(r.total_count),
    autoCount: Number(r.auto_count),
    fromOutlook: Number(r.from_outlook) === 1,
    estimatedCost,
  }
}

/** What's stored with a conversation read from Outlook (source_items.mail_meta). */
export interface MailMeta {
  conversationId: string
  /** The newest message, which "Open in Outlook" shows. */
  entryId: string
  storeId: string
  messageCount: number
  people: string
  /** The user wrote last, so nobody is waiting on their reply. */
  lastFromMe: boolean
  lastSentByMeAt: string | null
}

/**
 * Imported material (pasted text, transcript files, later Outlook mail). Every source is kept
 * permanently for the knowledge archive; the AI turns it into suggestions for the review queue.
 */
export class SourceService {
  constructor(
    private readonly db: DatabaseSync,
    private readonly provider: () => AiProvider,
    private readonly userName: () => string,
    suggestions?: SuggestionService,
  ) {
    this.suggestions = suggestions ?? new SuggestionService(db, new TaskService(db, () => DEFAULT_SETTINGS.priorityWeights), new BriefService(db), new ProjectService(db), new PersonService(db))
    this.aiLog = new AiLogService(db)
    this.nextActions = new NextActionService(db)
    this.adjustments = new PriorityAdjustmentService(db)
    this.copilot = new CopilotService(db)
  }

  private readonly copilot: CopilotService
  private readonly suggestions: SuggestionService
  private readonly aiLog: AiLogService
  private readonly nextActions: NextActionService
  private readonly adjustments: PriorityAdjustmentService

  /** What was sent to the AI and what came back, for each time this import was read. */
  aiRuns(sourceId: number): AiRun[] {
    return this.aiLog.runsFor(sourceId)
  }

  /** Recent imports, except Outlook mail, which is listed by mail import instead (see forMailImport). */
  list(limit = 30): SourceItem[] {
    return (this.db.prepare(`${SOURCE_SELECT} WHERE s.mail_import_id IS NULL ORDER BY s.imported_at DESC, s.id DESC LIMIT ?`).all(limit) as Record<string, unknown>[]).map((r) => this.toItem(r))
  }

  /** The conversations one Outlook mail import read, newest first. */
  forMailImport(importId: number): SourceItem[] {
    return (this.db.prepare(`${SOURCE_SELECT} WHERE s.mail_import_id = ? ORDER BY s.occurred_at DESC, s.id DESC`).all(importId) as Record<string, unknown>[]).map((r) => this.toItem(r))
  }

  private toItem(r: Record<string, unknown>): SourceItem {
    return toSource(r, this.aiLog.latestRunCost(Number(r.id)))
  }

  mailMeta(sourceId: number): MailMeta | null {
    const row = this.db.prepare('SELECT mail_meta FROM source_items WHERE id = ?').get(sourceId) as { mail_meta: string | null } | undefined
    return row?.mail_meta ? (JSON.parse(row.mail_meta) as MailMeta) : null
  }

  get(id: number): SourceItem | null {
    const row = this.db.prepare(`${SOURCE_SELECT} WHERE s.id = ?`).get(id) as Record<string, unknown> | undefined
    return row ? this.toItem(row) : null
  }

  /** Saves the source (skipping exact duplicates) and asks the AI for suggestions. */
  async importAndExtract(req: ImportRequest): Promise<ImportResult> {
    const content = cleanTranscript(req.content).trim()
    if (!content) throw new Error('There is nothing to import. Paste some text or choose a file.')
    const hash = contentHash(content)
    const existing = this.db.prepare('SELECT id FROM source_items WHERE content_hash = ?').get(hash) as { id: number } | undefined
    if (existing) return { source: this.get(Number(existing.id))!, duplicate: true, suggestionsCreated: 0, updatesAdded: 0, error: null }

    // An answer to a Copilot Prompt Generator prompt names and dates itself, and records what it covered.
    const marker = parseMarker(content)
    const given = req.title?.trim() ?? ''
    const kind: SourceKind = req.kind ?? (marker ? 'copilot_summary' : detectKind(content))
    const title = given || marker?.title || defaultTitle(content)
    // Not named by the user or the marker: the AI's name for it replaces the first line (see extract).
    const autoNamed = !given && !marker ? 1 : 0
    const occurredAt = marker ? marker.to.toISOString() : req.occurredOn ? new Date(`${req.occurredOn}T12:00:00`).toISOString() : nowIso()
    const id = transaction(this.db, () => {
      const id = Number(
        this.db
          .prepare('INSERT INTO source_items (kind, title, from_name, occurred_at, content, content_hash, imported_at, auto_named) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .run(kind, title, req.fromName?.trim() || null, occurredAt, content, hash, nowIso(), autoNamed).lastInsertRowid,
      )
      if (marker) this.copilot.record(marker, id)
      return id
    })
    return this.extract(id)
  }

  /** Renames an import. The AI won't rename it after this. */
  rename(id: number, title: string): SourceItem {
    const name = title.trim().replace(/\s+/g, ' ').slice(0, 200)
    if (!name) throw new Error('Give the import a name.')
    this.db.prepare('UPDATE source_items SET title = ?, auto_named = 0 WHERE id = ?').run(name, id)
    const item = this.get(id)
    if (!item) throw new Error(`Import ${id} not found`)
    return item
  }

  /** The open tasks, projects, and people as the AI would be sent them now. */
  extractionContext(): ExtractionContext {
    return buildExtractionContext(this.db, this.userName())
  }

  /**
   * Runs (or re-runs) extraction for a source. Pending suggestions from an earlier run are replaced.
   * `sent` is what the AI is sent instead of the current tasks, projects, and people: a mail run
   * passes the same one for every conversation so Claude can cache it. Answers are always checked
   * against the current ones, so an id that no longer exists is dropped.
   */
  async extract(sourceId: number, sent?: ExtractionContext): Promise<ImportResult> {
    const row = this.db.prepare('SELECT kind, title, from_name, occurred_at, content, auto_named, mail_meta FROM source_items WHERE id = ?').get(sourceId) as Record<string, unknown> | undefined
    if (!row) throw new Error(`Source ${sourceId} not found`)
    const ctx = this.extractionContext()
    let runId: number | null = null
    try {
      // Inside the try: a misconfigured provider (e.g. no API key) is reported on the source like any other failure.
      const provider = this.provider()
      runId = this.aiLog.startRun(sourceId, provider.label)
      const raw = await provider.extract(
        sent ?? ctx,
        {
          kind: row.kind as SourceKind,
          title: String(row.title),
          fromName: (row.from_name as string) ?? null,
          occurredAt: String(row.occurred_at),
          content: String(row.content),
        },
        this.aiLog.logFor(runId),
      )
      const dropped: DroppedSuggestion[] = []
      const drafts = applyMailRules(validateSuggestions(raw.suggestions, ctx, dropped), this.mailMeta(sourceId), dropped)
      // Next actions only for open tasks that were sent, and not for ones this import says are done.
      const finishing = new Set(drafts.filter((d) => d.kind === 'mark_done').map((d) => d.payload.taskId))
      const covered = new Set(ctx.tasks.map((t) => t.id).filter((id) => !finishing.has(id)))
      const nextActions = cleanNextActions(raw.next_actions, covered)
      const changes = cleanAdjustments(raw.priority_changes, covered)
      this.aiLog.finishRun(runId, { raw, kept: drafts, dropped })
      const now = nowIso()
      // A re-run keeps everything in Review if an earlier run already added updates, so repeats can be rejected.
      const addedBefore = Number((this.db.prepare(`SELECT COUNT(*) AS n FROM suggestions WHERE source_id = ? AND status = 'auto'`).get(sourceId) as { n: number }).n) > 0
      let updatesAdded = 0
      transaction(this.db, () => {
        // Shown on each task's card only; they change nothing and don't go to Review.
        this.nextActions.save(nextActions, { writtenBy: provider.label, origin: 'import', originLabel: String(row.title) })
        // Applied at once and shown on the priority card, with Remove; a score set by hand still wins.
        this.adjustments.save(changes, { writtenBy: provider.label, origin: 'import', originLabel: String(row.title) })
        this.db.prepare(`DELETE FROM suggestions WHERE source_id = ? AND status = 'pending'`).run(sourceId)
        const insert = this.db.prepare('INSERT INTO suggestions (source_id, kind, payload, evidence, created_at) VALUES (?, ?, ?, ?, ?)')
        // New projects and people come first in drafts, so tasks can link to their suggestion ids.
        const created = new Map<string, number>()
        const ref = (kind: string, name: string | undefined) => (name ? (created.get(`${kind}|${name.toLowerCase()}`) ?? null) : null)
        for (const d of drafts) {
          const payload = {
            ...d.payload,
            projectSuggestionId: ref('new_project', d.links?.project),
            requesterSuggestionId: ref('new_person', d.links?.requester),
            waitingOnSuggestionId: ref('new_person', d.links?.waitingOn),
          }
          const id = Number(insert.run(sourceId, d.kind, JSON.stringify(payload), d.evidence, now).lastInsertRowid)
          if (d.kind === 'new_project' || d.kind === 'new_person') created.set(`${d.kind}|${d.payload.title.toLowerCase()}`, id)
          // Context and status updates that don't move a date are added now and skip Review.
          if (!addedBefore && this.suggestions.addWithoutReview(id)) updatesAdded++
        }
        this.db.prepare('UPDATE source_items SET extracted_at = ?, extracted_by = ?, extract_error = NULL WHERE id = ?').run(now, provider.label, sourceId)
        // A text import the user didn't name takes the AI's name and type for it (not mail: it has a subject).
        const aiTitle = raw.item_title?.trim().replace(/\s+/g, ' ').slice(0, 80)
        if (Number(row.auto_named) === 1 && row.mail_meta == null && aiTitle) {
          const aiKind = raw.item_kind && raw.item_kind in SOURCE_KIND_LABELS ? raw.item_kind : (row.kind as SourceKind)
          this.db.prepare('UPDATE source_items SET title = ?, kind = ? WHERE id = ?').run(aiTitle, aiKind, sourceId)
        }
      })
      return { source: this.get(sourceId)!, duplicate: false, suggestionsCreated: drafts.length - updatesAdded, updatesAdded, error: null }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      this.aiLog.finishRun(runId ?? this.aiLog.startRun(sourceId, 'AI not set up'), { error: message })
      this.db.prepare('UPDATE source_items SET extract_error = ? WHERE id = ?').run(message, sourceId)
      return { source: this.get(sourceId)!, duplicate: false, suggestionsCreated: 0, updatesAdded: 0, error: message }
    }
  }

  /** Deletes a source and its pending suggestions. Tasks created from it are kept. */
  delete(id: number): void {
    this.db.prepare('DELETE FROM source_items WHERE id = ?').run(id)
  }
}

/**
 * Email facts the app knows better than the AI: if the user wrote last, nobody is waiting on
 * their reply; and a wait on someone starts when the user sent the ask, not when it's accepted.
 */
export function applyMailRules(drafts: SuggestionDraft[], meta: MailMeta | null, dropped: DroppedSuggestion[]): SuggestionDraft[] {
  if (!meta) return drafts
  return drafts.flatMap((d) => {
    if (d.kind === 'needs_reply' && meta.lastFromMe) {
      dropped.push({ kind: d.kind, title: d.payload.title, reason: 'You sent the latest message in this conversation' })
      return []
    }
    return d.kind === 'waiting_on' && meta.lastSentByMeAt ? [{ ...d, payload: { ...d.payload, waitingSince: meta.lastSentByMeAt } }] : [d]
  })
}

/** A first guess at what pasted text is, before the AI looks: a transcript, an email, or notes. */
export function detectKind(content: string): SourceKind {
  const head = content.slice(0, 4000)
  if (/^WEBVTT/i.test(head) || (head.match(/^\s*\d{1,2}:\d{2}(:\d{2})?\b/gm)?.length ?? 0) >= 3) return 'meeting_transcript'
  if (/^From:\s/im.test(head) && /^(Subject|Sent|To):\s/im.test(head)) return 'email'
  return 'note'
}

function defaultTitle(content: string): string {
  const first = content.split(/\r?\n/).find((l) => l.trim())?.trim() ?? 'Imported text'
  return first.length > 60 ? `${first.slice(0, 57)}…` : first
}
