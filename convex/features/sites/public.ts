import { ConvexError, v } from 'convex/values'
import { env } from '../../_generated/server'
import { authedMutation, authedQuery } from '../../lib/functions'
import { widgetPath } from '../feedback/validators'
import {
  allowedOrigins,
  cleanOrigins,
  cleanSiteInput,
  getOwnedSite,
  uniqueCode,
} from './utils'
import { maxOrigins, vSiteDetail, vSiteDoc, vSiteInput } from './validators'

const maxSitesListed = 100

const list = authedQuery({
  args: {},
  returns: v.array(vSiteDoc),
  handler: async (ctx) =>
    await ctx.db
      .query('sites')
      .withIndex('by_ownerId', (q) => q.eq('ownerId', ctx.userId))
      .order('desc')
      .take(maxSitesListed),
})

const get = authedQuery({
  args: { siteId: v.id('sites') },
  returns: vSiteDetail,
  handler: async (ctx, { siteId }) => {
    const site = await getOwnedSite(ctx, siteId, ctx.userId)
    return {
      site,
      lineNumber: env.LINQ_LINE_NUMBER ?? null,
      widget: {
        endpoint: new URL(widgetPath, env.CONVEX_SITE_URL).href,
        // The script is a static file in the frontend's public folder.
        scriptUrl: env.SITE_URL
          ? new URL('/genie.js', env.SITE_URL).href
          : null,
        allowedOrigins: allowedOrigins(site),
      },
    }
  },
})

const create = authedMutation({
  args: vSiteInput,
  returns: v.id('sites'),
  handler: async (ctx, input) => {
    const site = cleanSiteInput(input)
    return await ctx.db.insert('sites', {
      ...site,
      ownerId: ctx.userId,
      code: await uniqueCode(ctx, site.name),
    })
  },
})

// The code stays the same, since people may already have it.
const update = authedMutation({
  args: { siteId: v.id('sites'), ...vSiteInput },
  returns: v.null(),
  handler: async (ctx, { siteId, ...input }) => {
    await getOwnedSite(ctx, siteId, ctx.userId)
    await ctx.db.patch('sites', siteId, cleanSiteInput(input))
    return null
  },
})

// Replaces the extra origins the widget may post from.
const setOrigins = authedMutation({
  args: { siteId: v.id('sites'), origins: v.array(v.string()) },
  returns: v.array(v.string()),
  handler: async (ctx, { siteId, origins }) => {
    const site = await getOwnedSite(ctx, siteId, ctx.userId)
    if (origins.length > maxOrigins * 2) {
      throw new ConvexError(
        `A site can have up to ${maxOrigins} extra origins.`,
      )
    }
    const cleaned = cleanOrigins(origins, site.url)
    await ctx.db.patch('sites', siteId, { origins: cleaned })
    return cleaned
  },
})

export const publicApi = { list, get, create, update, setOrigins }
