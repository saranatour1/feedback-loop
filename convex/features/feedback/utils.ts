import {
  categories,
  maxEmailLength,
  maxPageUrlLength,
  maxSubmissionLength,
  previewLength,
} from './validators'
import type { Infer } from 'convex/values'
import type { Id } from '../../_generated/dataModel'
import type { MutationCtx, QueryCtx } from '../../_generated/server'
import type { vCategory } from './validators'

type Category = Infer<typeof vCategory>

// The site code is the first word of a new conversation: the site's text link
// prefills it, and anyone who leaves it out is asked for it. Only checking the
// first word stops ordinary words ("hi", "it") from matching a site by accident.
export const leadingCode = (text: string): string | null =>
  text.toUpperCase().match(/^[^A-Z0-9]*([A-Z0-9]+)/)?.[1] ?? null

export const touchThread = async (
  ctx: MutationCtx,
  threadId: Id<'threads'>,
  text: string,
) => {
  await ctx.db.patch('threads', threadId, {
    lastMessageAt: Date.now(),
    lastMessagePreview: text.slice(0, previewLength),
  })
}

export const isCategory = (value: unknown): value is Category =>
  typeof value === 'string' &&
  (categories as ReadonlyArray<string>).includes(value)

// Loose on purpose: the address is only shown to the owner, to reply to.
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type SubmissionInput = { text: string; email?: string; pageUrl?: string }

/** Trims a widget message, or says why it can't be stored. */
export const cleanSubmission = (
  input: SubmissionInput,
): { ok: true; value: SubmissionInput } | { ok: false; error: string } => {
  const text = input.text.trim()
  if (!text) return { ok: false, error: 'Write a message first.' }
  if (text.length > maxSubmissionLength) {
    return {
      ok: false,
      error: `Messages can be up to ${maxSubmissionLength} characters.`,
    }
  }
  const emailInput = input.email?.trim() ?? ''
  const email = emailInput === '' ? undefined : emailInput
  if (
    email !== undefined &&
    (email.length > maxEmailLength || !emailPattern.test(email))
  ) {
    return { ok: false, error: "That email address doesn't look right." }
  }
  // The page is context, not the message, so a bad one is dropped instead of
  // refusing the whole message.
  const page = input.pageUrl?.trim() ?? ''
  const pageUrl =
    page.length <= maxPageUrlLength && /^https?:\/\/\S+$/.test(page)
      ? page
      : undefined
  return { ok: true, value: { text, email, pageUrl } }
}

export type InboxFilter = {
  siteId?: Id<'sites'>
  category?: Category
  unreadOnly: boolean
}

/**
 * The owner's widget messages that match an inbox filter, through the index
 * that covers it. Check the caller owns filter.siteId before calling.
 */
export const submissionsQuery = (
  ctx: QueryCtx,
  ownerId: Id<'users'>,
  { siteId, category, unreadOnly }: InboxFilter,
) => {
  const table = ctx.db.query('submissions')
  if (siteId !== undefined) {
    if (unreadOnly && category !== undefined) {
      return table.withIndex('by_siteId_and_unread_and_category', (q) =>
        q.eq('siteId', siteId).eq('unread', true).eq('category', category),
      )
    }
    if (unreadOnly) {
      return table.withIndex('by_siteId_and_unread', (q) =>
        q.eq('siteId', siteId).eq('unread', true),
      )
    }
    if (category !== undefined) {
      return table.withIndex('by_siteId_and_category', (q) =>
        q.eq('siteId', siteId).eq('category', category),
      )
    }
    return table.withIndex('by_siteId', (q) => q.eq('siteId', siteId))
  }
  if (unreadOnly && category !== undefined) {
    return table.withIndex('by_ownerId_and_unread_and_category', (q) =>
      q.eq('ownerId', ownerId).eq('unread', true).eq('category', category),
    )
  }
  if (unreadOnly) {
    return table.withIndex('by_ownerId_and_unread', (q) =>
      q.eq('ownerId', ownerId).eq('unread', true),
    )
  }
  if (category !== undefined) {
    return table.withIndex('by_ownerId_and_category', (q) =>
      q.eq('ownerId', ownerId).eq('category', category),
    )
  }
  return table.withIndex('by_ownerId', (q) => q.eq('ownerId', ownerId))
}
