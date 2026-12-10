import { v } from 'convex/values'

export const maxReplyLength = 1000
// How much of the latest message the dashboard shows in the thread list.
export const previewLength = 140

export const threadFields = {
  siteId: v.id('sites'),
  // Linq's chat id. One thread per chat.
  chatId: v.string(),
  // The texter's handle (phone number or email), as Linq reports it.
  from: v.string(),
  // The message that opened the thread, so a redelivered webhook can tell
  // whether it still owes the welcome reply.
  firstLinqMessageId: v.string(),
  lastMessageAt: v.number(),
  lastMessagePreview: v.string(),
}

export const vDirection = v.union(v.literal('in'), v.literal('out'))

export const vStatus = v.union(
  v.literal('sending'),
  v.literal('sent'),
  v.literal('failed'),
)

export const messageFields = {
  threadId: v.id('threads'),
  direction: vDirection,
  text: v.string(),
  // Linq's id for the message, once known. Used to drop redelivered webhooks.
  linqMessageId: v.optional(v.string()),
  // Outbound only.
  status: v.optional(vStatus),
}

export const Thread = v.object(threadFields)
export const Message = v.object(messageFields)

export const vThreadDoc = v.object({
  _id: v.id('threads'),
  _creationTime: v.number(),
  ...threadFields,
})

export const vMessageDoc = v.object({
  _id: v.id('messages'),
  _creationTime: v.number(),
  ...messageFields,
})

export const vInboundArgs = {
  chatId: v.string(),
  from: v.string(),
  text: v.string(),
  messageId: v.string(),
}

// Messages people send through the embeddable widget.

// The HTTP route the widget posts to, on the deployment's .convex.site URL.
export const widgetPath = '/widget/feedback'

export const categories = ['critical', 'bug', 'feature', 'feedback'] as const

export const vCategory = v.union(
  v.literal('critical'),
  v.literal('bug'),
  v.literal('feature'),
  v.literal('feedback'),
)

export const maxSubmissionLength = 2000
export const maxEmailLength = 254
export const maxPageUrlLength = 1000

// Who the visitor is on the owner's own site, when that site passes it to the
// widget. The site's page says so and nothing checks it, so the inbox shows it
// as a hint, not as proof.
export const maxPersonIdLength = 200
export const maxPersonNameLength = 120
export const maxPersonFields = 10
export const maxFieldKeyLength = 40
export const maxFieldValueLength = 200

export const vPerson = v.object({
  // The site's own ID for them.
  id: v.optional(v.string()),
  name: v.optional(v.string()),
  // Extras such as plan or company. Pairs rather than an object, so any key
  // the site uses can be stored, in the order it gave them.
  fields: v.optional(v.array(v.object({ key: v.string(), value: v.string() }))),
})

export const submissionFields = {
  // Copied from the site, so the all-sites inbox can be read by index.
  ownerId: v.id('users'),
  siteId: v.id('sites'),
  category: vCategory,
  text: v.string(),
  // Only if the visitor wants a reply.
  email: v.optional(v.string()),
  // The page the widget was opened on.
  pageUrl: v.optional(v.string()),
  // Set when the site passed in who is signed in.
  person: v.optional(vPerson),
  unread: v.boolean(),
}

export const Submission = v.object(submissionFields)

export const vSubmissionDoc = v.object({
  _id: v.id('submissions'),
  _creationTime: v.number(),
  ...submissionFields,
})

export const vWidgetSubmission = {
  // The site's code, from the snippet's data-site attribute.
  code: v.string(),
  // The browser's Origin header. Null when the request had none.
  origin: v.union(v.string(), v.null()),
  category: vCategory,
  text: v.string(),
  email: v.optional(v.string()),
  pageUrl: v.optional(v.string()),
  person: v.optional(vPerson),
}

export const vWidgetResult = v.union(
  v.object({ ok: v.literal(true) }),
  v.object({
    ok: v.literal(false),
    status: v.union(
      v.literal(400),
      v.literal(403),
      v.literal(404),
      v.literal(429),
    ),
    error: v.string(),
  }),
)

export const vCategoryCounts = v.object({
  critical: v.number(),
  bug: v.number(),
  feature: v.number(),
  feedback: v.number(),
})

export const vInboxStats = v.object({
  unread: v.object({ total: v.number(), ...vCategoryCounts.fields }),
  unreadBySite: v.array(v.object({ siteId: v.id('sites'), count: v.number() })),
  // One entry per day between consecutive dayStarts.
  days: v.array(v.object({ start: v.number(), ...vCategoryCounts.fields })),
  // True when a count hit the scan limit, so the numbers are a floor.
  capped: v.boolean(),
})

export const vInboundResult = v.union(
  v.object({
    kind: v.literal('started'),
    threadId: v.id('threads'),
    siteName: v.string(),
    ask: v.string(),
  }),
  v.object({ kind: v.literal('continued') }),
  v.object({ kind: v.literal('unknown') }),
)
