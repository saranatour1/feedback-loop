import { ConvexError } from 'convex/values'
import {
  maxAskLength,
  maxNameLength,
  maxOrigins,
  maxUrlLength,
} from './validators'
import type { Doc, Id } from '../../_generated/dataModel'
import type { QueryCtx } from '../../_generated/server'

/** The site, if userId owns it. Throws the same error for missing and not-owned. */
export const getOwnedSite = async (
  ctx: QueryCtx,
  siteId: Id<'sites'>,
  userId: Id<'users'>,
): Promise<Doc<'sites'>> => {
  const site = await ctx.db.get('sites', siteId)
  if (site === null || site.ownerId !== userId) {
    throw new ConvexError('Site not found')
  }
  return site
}

export const cleanSiteInput = (input: {
  name: string
  url: string
  ask: string
}) => {
  const name = input.name.trim()
  const url = input.url.trim()
  const ask = input.ask.trim()
  if (!name || name.length > maxNameLength) {
    throw new ConvexError(`Name must be 1 to ${maxNameLength} characters.`)
  }
  if (!/^https?:\/\/\S+$/.test(url) || url.length > maxUrlLength) {
    throw new ConvexError('URL must start with http:// or https://.')
  }
  if (!ask || ask.length > maxAskLength) {
    throw new ConvexError(
      `What you want feedback on must be 1 to ${maxAskLength} characters.`,
    )
  }
  return { name, url, ask }
}

/** The origin of an http(s) URL, e.g. https://example.com, or null. */
export const originOf = (url: string): string | null => {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
      ? parsed.origin
      : null
  } catch {
    return null
  }
}

/** Where the widget may post from: the site URL's origin, then the extras. */
export const allowedOrigins = (site: Doc<'sites'>): Array<string> => {
  const own = originOf(site.url)
  return [...(own === null ? [] : [own]), ...(site.origins ?? [])]
}

// Stores origins only, so https://example.com/page is kept as
// https://example.com. The site URL's own origin is always allowed, so it
// isn't stored again.
export const cleanOrigins = (
  origins: ReadonlyArray<string>,
  siteUrl: string,
): Array<string> => {
  const own = originOf(siteUrl)
  const cleaned: Array<string> = []
  for (const raw of origins) {
    const origin = originOf(raw.trim())
    if (origin === null) {
      throw new ConvexError(
        `"${raw.slice(0, 80)}" isn't a web address. Use the form https://example.com.`,
      )
    }
    if (origin !== own && !cleaned.includes(origin)) cleaned.push(origin)
  }
  if (cleaned.length > maxOrigins) {
    throw new ConvexError(`A site can have up to ${maxOrigins} extra origins.`)
  }
  return cleaned
}

// Readable codes people can type into a text: the site name's letters and
// digits, uppercased, plus a number if that's taken.
const maxCodeAttempts = 20

export const uniqueCode = async (ctx: QueryCtx, name: string) => {
  const base =
    name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8) || 'SITE'
  for (let attempt = 1; attempt <= maxCodeAttempts; attempt++) {
    const code = attempt === 1 ? base : `${base}${attempt}`
    const taken = await ctx.db
      .query('sites')
      .withIndex('by_code', (q) => q.eq('code', code))
      .unique()
    if (taken === null) return code
  }
  throw new ConvexError('Could not find a free code. Try a different name.')
}
