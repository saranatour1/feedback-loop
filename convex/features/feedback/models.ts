import { defineTable } from 'convex/server'
import { Message, Submission, Thread } from './validators'

export const threadsTable = defineTable(Thread)
  .index('by_chatId', ['chatId'])
  .index('by_siteId_and_lastMessageAt', ['siteId', 'lastMessageAt'])

export const messagesTable = defineTable(Message)
  .index('by_threadId', ['threadId'])
  .index('by_linqMessageId', ['linqMessageId'])

// One index per inbox filter combination (scope, unread only, category), so
// every list is read newest first without scanning past rows it skips.
export const submissionsTable = defineTable(Submission)
  // eslint-disable-next-line @convex-dev/no-duplicate-indexes -- newest first across categories
  .index('by_ownerId', ['ownerId'])
  .index('by_ownerId_and_category', ['ownerId', 'category'])
  // eslint-disable-next-line @convex-dev/no-duplicate-indexes -- newest first across categories
  .index('by_ownerId_and_unread', ['ownerId', 'unread'])
  .index('by_ownerId_and_unread_and_category', [
    'ownerId',
    'unread',
    'category',
  ])
  // eslint-disable-next-line @convex-dev/no-duplicate-indexes -- newest first across categories
  .index('by_siteId', ['siteId'])
  .index('by_siteId_and_category', ['siteId', 'category'])
  // eslint-disable-next-line @convex-dev/no-duplicate-indexes -- newest first across categories
  .index('by_siteId_and_unread', ['siteId', 'unread'])
  .index('by_siteId_and_unread_and_category', ['siteId', 'unread', 'category'])
