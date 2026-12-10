import { feedbackApi } from '../features/feedback'

export const {
  listThreads,
  listMessages,
  reply,
  listSubmissions,
  stats,
  setUnread,
  markAllRead,
  submitFromWidget,
  recordInbound,
  recordOutbound,
  onMessage,
  getOutbound,
  markOutbound,
  sendOwnerReply,
  registerWebhook,
} = feedbackApi
