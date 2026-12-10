import { v } from 'convex/values'

// The OAuth env vars are required by the auth components, so a deployment
// without an OAuth app sets them to this placeholder, meaning "not configured".
export const UNSET = 'unset'

export const vSignInMethods = v.object({
  emailMagicLink: v.boolean(),
  github: v.boolean(),
  google: v.boolean(),
  discord: v.boolean(),
})
