import { httpRouter } from 'convex/server'
import { internal } from './_generated/api'
import { httpAction } from './_generated/server'
import { linq } from './features/feedback/linq'
import { isCategory } from './features/feedback/utils'
import { widgetPath } from './features/feedback/validators'

const http = httpRouter()
// POST <CONVEX_SITE_URL>/linq/webhook
linq.registerRoutes(http)

// The widget runs on other people's pages, so its route needs CORS. Echoing
// the Origin lets the widget read error messages; submitFromWidget decides
// whether that origin may post for the site.
const corsHeaders = (origin: string | null) => ({
  'Access-Control-Allow-Origin': origin ?? '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
})

const json = (body: object, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  })

// Comfortably more than the longest valid message plus its other fields.
const maxBodyLength = 16_000

const isOptionalString = (value: unknown): value is string | undefined =>
  value === undefined || typeof value === 'string'

http.route({
  path: widgetPath,
  method: 'OPTIONS',
  handler: httpAction((_ctx, req) =>
    Promise.resolve(
      new Response(null, {
        status: 204,
        headers: corsHeaders(req.headers.get('Origin')),
      }),
    ),
  ),
})

// POST <CONVEX_SITE_URL>/widget/feedback
// Body: { site, category, text, email?, pageUrl? }
http.route({
  path: widgetPath,
  method: 'POST',
  handler: httpAction(async (ctx, req) => {
    const origin = req.headers.get('Origin')
    const raw = await req.text()
    if (raw.length > maxBodyLength) {
      return json({ error: 'That message is too long.' }, 413, origin)
    }
    let body: unknown
    try {
      body = JSON.parse(raw)
    } catch {
      return json({ error: 'Send the message as JSON.' }, 400, origin)
    }
    if (typeof body !== 'object' || body === null) {
      return json({ error: 'Send the message as JSON.' }, 400, origin)
    }
    const { site, category, text, email, pageUrl } = body as Record<
      string,
      unknown
    >
    if (
      typeof site !== 'string' ||
      !isCategory(category) ||
      typeof text !== 'string' ||
      !isOptionalString(email) ||
      !isOptionalString(pageUrl)
    ) {
      return json({ error: 'Some fields are missing or wrong.' }, 400, origin)
    }
    const result = await ctx.runMutation(
      internal.api.feedback.submitFromWidget,
      {
        code: site,
        origin,
        category,
        text,
        email,
        pageUrl,
      },
    )
    return result.ok
      ? json({ ok: true }, 201, origin)
      : json({ error: result.error }, result.status, origin)
  }),
})

export default http
