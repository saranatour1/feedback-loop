import {
  paginationOptsValidator,
  paginationResultValidator,
} from 'convex/server'
import { ConvexError, v } from 'convex/values'
import { internal } from '../../_generated/api'
import { authedMutation, authedQuery } from '../../lib/functions'
import { getOwnedSite } from '../sites/utils'
import { submissionsQuery, touchThread } from './utils'
import {
  maxReplyLength,
  vCategory,
  vInboxStats,
  vMessageDoc,
  vSubmissionDoc,
  vThreadDoc,
} from './validators'
import type { Id } from '../../_generated/dataModel'

const maxThreadsListed = 50
const maxMessagesListed = 100
// Counts scan at most this many rows each. Past it, stats report capped.
const maxCounted = 1000
const maxStatsDays = 31
const maxMarkedAtOnce = 200

const listThreads = authedQuery({
  args: { siteId: v.id('sites') },
  returns: v.array(vThreadDoc),
  handler: async (ctx, { siteId }) => {
    await getOwnedSite(ctx, siteId, ctx.userId)
    return await ctx.db
      .query('threads')
      .withIndex('by_siteId_and_lastMessageAt', (q) => q.eq('siteId', siteId))
      .order('desc')
      .take(maxThreadsListed)
  },
})

// The latest messages in a thread, oldest first.
const listMessages = authedQuery({
  args: { threadId: v.id('threads') },
  returns: v.array(vMessageDoc),
  handler: async (ctx, { threadId }) => {
    const thread = await ctx.db.get('threads', threadId)
    if (thread === null) throw new ConvexError('Conversation not found')
    await getOwnedSite(ctx, thread.siteId, ctx.userId)
    const latest = await ctx.db
      .query('messages')
      .withIndex('by_threadId', (q) => q.eq('threadId', threadId))
      .order('desc')
      .take(maxMessagesListed)
    return latest.reverse()
  },
})

const reply = authedMutation({
  args: { threadId: v.id('threads'), text: v.string() },
  returns: v.id('messages'),
  handler: async (ctx, { threadId, text }) => {
    const thread = await ctx.db.get('threads', threadId)
    if (thread === null) throw new ConvexError('Conversation not found')
    await getOwnedSite(ctx, thread.siteId, ctx.userId)
    const body = text.trim()
    if (!body || body.length > maxReplyLength) {
      throw new ConvexError(
        `Replies must be 1 to ${maxReplyLength} characters.`,
      )
    }
    const messageId = await ctx.db.insert('messages', {
      threadId,
      direction: 'out',
      text: body,
      status: 'sending',
    })
    await touchThread(ctx, threadId, body)
    await ctx.scheduler.runAfter(0, internal.api.feedback.sendOwnerReply, {
      messageId,
    })
    return messageId
  },
})

// Widget messages across the owner's sites, or one site, newest first.
const listSubmissions = authedQuery({
  args: {
    paginationOpts: paginationOptsValidator,
    siteId: v.optional(v.id('sites')),
    category: v.optional(vCategory),
    unreadOnly: v.boolean(),
  },
  returns: paginationResultValidator(vSubmissionDoc),
  handler: async (ctx, { paginationOpts, ...filter }) => {
    if (filter.siteId !== undefined) {
      await getOwnedSite(ctx, filter.siteId, ctx.userId)
    }
    return await submissionsQuery(ctx, ctx.userId, filter)
      .order('desc')
      .paginate(paginationOpts)
  },
})

const emptyCounts = () => ({ critical: 0, bug: 0, feature: 0, feedback: 0 })

// Numbers for the inbox dashboard. The client passes the start of each day
// it wants counted, in its own time zone, plus the end of the last day; a
// query can't read the clock itself.
const stats = authedQuery({
  args: {
    siteId: v.optional(v.id('sites')),
    dayStarts: v.array(v.number()),
  },
  returns: vInboxStats,
  handler: async (ctx, { siteId, dayStarts }) => {
    if (siteId !== undefined) await getOwnedSite(ctx, siteId, ctx.userId)
    const increasing = dayStarts.every(
      (start, i) => i === 0 || start > dayStarts[i - 1],
    )
    if (
      dayStarts.length < 2 ||
      dayStarts.length > maxStatsDays + 1 ||
      !increasing
    ) {
      throw new ConvexError(
        `dayStarts must be 2 to ${maxStatsDays + 1} increasing times.`,
      )
    }
    const inScope = (row: { siteId: Id<'sites'> }) =>
      siteId === undefined || row.siteId === siteId

    const unreadRows = await ctx.db
      .query('submissions')
      .withIndex('by_ownerId_and_unread', (q) =>
        q.eq('ownerId', ctx.userId).eq('unread', true),
      )
      .take(maxCounted + 1)
    const recentRows = await ctx.db
      .query('submissions')
      .withIndex('by_ownerId', (q) =>
        q
          .eq('ownerId', ctx.userId)
          .gte('_creationTime', dayStarts[0])
          .lt('_creationTime', dayStarts[dayStarts.length - 1]),
      )
      .take(maxCounted + 1)

    const unread = { total: 0, ...emptyCounts() }
    const bySite = new Map<Id<'sites'>, number>()
    for (const row of unreadRows.slice(0, maxCounted)) {
      bySite.set(row.siteId, (bySite.get(row.siteId) ?? 0) + 1)
      if (!inScope(row)) continue
      unread.total += 1
      unread[row.category] += 1
    }

    const days = dayStarts
      .slice(0, -1)
      .map((start) => ({ start, ...emptyCounts() }))
    for (const row of recentRows.slice(0, maxCounted)) {
      if (!inScope(row)) continue
      // The last day that starts at or before the row was created.
      let day = days.length - 1
      while (day > 0 && dayStarts[day] > row._creationTime) day -= 1
      days[day][row.category] += 1
    }

    return {
      unread,
      unreadBySite: [...bySite].map(([id, count]) => ({ siteId: id, count })),
      days,
      capped: unreadRows.length > maxCounted || recentRows.length > maxCounted,
    }
  },
})

const setUnread = authedMutation({
  args: { submissionId: v.id('submissions'), unread: v.boolean() },
  returns: v.null(),
  handler: async (ctx, { submissionId, unread }) => {
    const submission = await ctx.db.get('submissions', submissionId)
    if (submission === null || submission.ownerId !== ctx.userId) {
      throw new ConvexError('Message not found')
    }
    await ctx.db.patch('submissions', submissionId, { unread })
    return null
  },
})

// Marks the unread messages that match a filter as read, a batch at a time.
// `more` says some are left, so the client can offer to continue.
const markAllRead = authedMutation({
  args: {
    siteId: v.optional(v.id('sites')),
    category: v.optional(vCategory),
  },
  returns: v.object({ marked: v.number(), more: v.boolean() }),
  handler: async (ctx, { siteId, category }) => {
    if (siteId !== undefined) await getOwnedSite(ctx, siteId, ctx.userId)
    const rows = await submissionsQuery(ctx, ctx.userId, {
      siteId,
      category,
      unreadOnly: true,
    }).take(maxMarkedAtOnce + 1)
    const batch = rows.slice(0, maxMarkedAtOnce)
    for (const row of batch) {
      await ctx.db.patch('submissions', row._id, { unread: false })
    }
    return { marked: batch.length, more: rows.length > maxMarkedAtOnce }
  },
})

export const publicApi = {
  listThreads,
  listMessages,
  reply,
  listSubmissions,
  stats,
  setUnread,
  markAllRead,
}
