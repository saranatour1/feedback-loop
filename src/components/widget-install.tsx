import { useForm } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { ConvexError } from 'convex/values'
import { CheckIcon, CopyIcon, SparklesIcon, XIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../../convex/_generated/api'
import type { ReactNode } from 'react'
import type { FunctionReturnType } from 'convex/server'
import type { Doc } from '../../convex/_generated/dataModel'
import type { Category } from '~/lib/categories'
import { categoryStyles } from '~/components/category-badge'
import { FieldErrors } from '~/components/site-form'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import {
  Card,
  CardDescription,
  CardHeader,
  CardPanel,
  CardTitle,
} from '~/components/ui/card'
import { Field, FieldLabel } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { Tabs, TabsList, TabsPanel, TabsTab } from '~/components/ui/tabs'
import { Toggle } from '~/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group'
import { categories, categoryLabels } from '~/lib/categories'
import { cn } from '~/lib/utils'

type Widget = FunctionReturnType<typeof api.api.sites.get>['widget']
type Position = 'bottom-right' | 'bottom-left'

// The widget prints white text on a custom accent, so each of these keeps
// at least 4.5:1 contrast with white.
const accents = [
  { value: 'neutral', label: 'Neutral', color: null },
  { value: '#2563eb', label: 'Blue', color: '#2563eb' },
  { value: '#047857', label: 'Green', color: '#047857' },
  { value: '#7c3aed', label: 'Violet', color: '#7c3aed' },
  { value: '#be185d', label: 'Pink', color: '#be185d' },
  { value: '#c2410c', label: 'Orange', color: '#c2410c' },
] as const

const positions: ReadonlyArray<{ value: Position; label: string }> = [
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'bottom-right', label: 'Bottom right' },
]

export function WidgetInstall({
  site,
  widget,
}: {
  site: Doc<'sites'>
  widget: Widget
}) {
  const [accent, setAccent] = useState<string>('neutral')
  const [position, setPosition] = useState<Position>('bottom-right')
  const [enabled, setEnabled] = useState<ReadonlyArray<Category>>(categories)
  const accentColor = accents.find((a) => a.value === accent)?.color ?? null

  const snippet = [
    '<script',
    `  src="${scriptUrl(widget)}"`,
    `  data-site="${site.code}"`,
    `  data-endpoint="${widget.endpoint}"`,
    accentColor && `  data-accent="${accentColor}"`,
    position === 'bottom-left' && '  data-position="bottom-left"',
    enabled.length < categories.length &&
      `  data-categories="${enabled.join(',')}"`,
    '  async',
    '></script>',
  ]
    .filter(Boolean)
    .join('\n')

  return (
    <Card>
      <CardHeader>
        <CardTitle>Widget</CardTitle>
        <CardDescription>
          A message box for any page you can edit: a static site, WordPress, a
          docs site or an app. Messages land in your{' '}
          <Link
            to="/inbox"
            search={{ site: site._id }}
            className="text-foreground underline underline-offset-4"
          >
            inbox
          </Link>
          .
        </CardDescription>
      </CardHeader>
      <CardPanel className="flex flex-col gap-6">
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <Option label="What people can send">
            {/* Separate toggles rather than a joined group, so they wrap on
                phones. */}
            <div
              role="group"
              aria-label="What people can send"
              className="flex flex-wrap gap-1.5"
            >
              {categories.map((c) => {
                const Icon = categoryStyles[c].icon
                return (
                  <Toggle
                    key={c}
                    variant="outline"
                    size="sm"
                    pressed={enabled.includes(c)}
                    onPressedChange={(pressed) => {
                      const picked = categories.filter((other) =>
                        other === c ? pressed : enabled.includes(other),
                      )
                      // The widget needs at least one type to offer.
                      if (picked.length > 0) setEnabled(picked)
                    }}
                  >
                    <Icon aria-hidden />
                    {categoryLabels[c]}
                  </Toggle>
                )
              })}
            </div>
          </Option>
          <Option label="Button color">
            <ToggleGroup
              size="sm"
              aria-label="Button color"
              value={[accent]}
              onValueChange={(next) => {
                const picked = next.at(0)
                if (typeof picked === 'string') setAccent(picked)
              }}
            >
              {accents.map((a) => (
                <ToggleGroupItem
                  key={a.value}
                  value={a.value}
                  aria-label={a.label}
                >
                  <span
                    className={cn(
                      'size-4 rounded-full border border-black/10',
                      a.color === null && 'bg-primary',
                    )}
                    style={a.color ? { backgroundColor: a.color } : undefined}
                  />
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Option>
          <Option label="Position">
            <ToggleGroup
              variant="outline"
              size="sm"
              aria-label="Position"
              value={[position]}
              onValueChange={(next) => {
                const picked = positions.find((p) => p.value === next.at(0))
                if (picked) setPosition(picked.value)
              }}
            >
              {positions.map((p) => (
                <ToggleGroupItem key={p.value} value={p.value}>
                  {p.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Option>
        </div>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_16rem]">
          <Snippet snippet={snippet} />
          <Preview
            host={hostOf(site.url)}
            accent={accentColor}
            position={position}
          />
        </div>

        <SignedInVisitors />

        <AllowedOrigins site={site} widget={widget} />
      </CardPanel>
    </Card>
  )
}

const identifyInSnippet = `<script
  ...the attributes above...
  data-user-id="u_42"
  data-user-name="Jo Smith"
  data-user-plan="Pro"
  async
></script>`

const identifyFromCode = `// After sign-in. Fields can be any short text, up to 10.
FeedbackLoop.identify({
  id: user.id,
  name: user.name,
  fields: { plan: user.plan, company: user.company },
})

// After sign-out.
FeedbackLoop.identify(null)

// If this can run before the widget loads, add this line first:
window.FeedbackLoop ??= { identify(user) { this.user = user } }`

function SignedInVisitors() {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="signed-in-title">
      <div className="flex flex-col gap-1">
        <h3 id="signed-in-title" className="font-medium text-sm">
          Signed-in visitors
        </h3>
        <p className="text-muted-foreground text-sm">
          If people sign in to your site, tell the widget who they are. Their
          name, ID and any fields you add show on their messages in the inbox.
          Your page sends these and nothing checks them, so treat them as a
          hint, not proof.
        </p>
      </div>
      <Tabs defaultValue="snippet">
        <TabsList>
          <TabsTab value="snippet">In the snippet</TabsTab>
          <TabsTab value="code">From your code</TabsTab>
        </TabsList>
        <TabsPanel value="snippet" className="flex flex-col gap-2 pt-3">
          <p className="text-muted-foreground text-sm">
            For pages your server renders for the signed-in person. Each{' '}
            <code>data-user-&lt;field&gt;</code> attribute becomes a field.
          </p>
          <CodeBlock code={identifyInSnippet} />
        </TabsPanel>
        <TabsPanel value="code" className="flex flex-col gap-2 pt-3">
          <p className="text-muted-foreground text-sm">
            For apps where people sign in and out without a page load.
          </p>
          <CodeBlock code={identifyFromCode} />
        </TabsPanel>
      </Tabs>
    </section>
  )
}

function CodeBlock({ code }: { code: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed">
      <code>{code}</code>
    </pre>
  )
}

function Option({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-medium text-sm">{label}</span>
      {children}
    </div>
  )
}

// SITE_URL is optional on the deployment; until it's set, assume the app is
// served from the origin this page is on.
function scriptUrl(widget: Widget) {
  if (widget.scriptUrl) return widget.scriptUrl
  if (typeof window === 'undefined') return '/genie.js'
  return new URL('/genie.js', window.location.origin).href
}

function hostOf(url: string) {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

function Snippet({ snippet }: { snippet: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-sm">
          Paste this before the closing <code>&lt;/body&gt;</code> tag
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            void navigator.clipboard
              .writeText(snippet)
              .then(() => setCopied(true))
          }
        >
          {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
      <CodeBlock code={snippet} />
    </div>
  )
}

function Preview({
  host,
  accent,
  position,
}: {
  host: string
  accent: string | null
  position: Position
}) {
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="font-medium text-sm">
        How it sits on {host}
      </figcaption>
      <div
        aria-hidden
        className="relative flex h-40 flex-col gap-2 overflow-hidden rounded-lg border bg-background p-3"
      >
        <span className="h-2 w-1/2 rounded-full bg-muted" />
        <span className="h-2 w-3/4 rounded-full bg-muted" />
        <span className="h-2 w-2/3 rounded-full bg-muted" />
        <span
          className={cn(
            'absolute bottom-3 flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold text-xs shadow-md',
            position === 'bottom-left' ? 'left-3' : 'right-3',
            accent === null
              ? 'bg-primary text-primary-foreground'
              : 'text-white',
          )}
          style={accent ? { backgroundColor: accent } : undefined}
        >
          <SparklesIcon className="size-3.5" />
          Feedback
        </span>
      </div>
    </figure>
  )
}

function AllowedOrigins({
  site,
  widget,
}: {
  site: Doc<'sites'>
  widget: Widget
}) {
  const setOrigins = useMutation(api.api.sites.setOrigins)
  const [serverError, setServerError] = useState<string | null>(null)
  const extras = site.origins ?? []

  const save = async (origins: Array<string>) => {
    setServerError(null)
    try {
      await setOrigins({ siteId: site._id, origins })
      return true
    } catch (err) {
      setServerError(
        err instanceof ConvexError
          ? String(err.data)
          : 'Could not save. Try again.',
      )
      return false
    }
  }

  const form = useForm({
    defaultValues: { origin: '' },
    onSubmit: async ({ value, formApi }) => {
      if (await save([...extras, value.origin.trim()])) formApi.reset()
    },
  })

  return (
    <section className="flex flex-col gap-3" aria-labelledby="origins-title">
      <div className="flex flex-col gap-1">
        <h3 id="origins-title" className="font-medium text-sm">
          Allowed origins
        </h3>
        <p className="text-muted-foreground text-sm">
          The site code is public, so the inbox only takes messages sent from
          these addresses. Add one for each domain the widget runs on, like a
          www. or staging address.
        </p>
      </div>
      <ul className="flex flex-col divide-y rounded-lg border">
        {widget.allowedOrigins.map((origin) => {
          const extra = extras.includes(origin)
          return (
            <li
              key={origin}
              className="flex min-h-11 items-center gap-2 px-3 py-1.5 text-sm"
            >
              <span className="flex-1 truncate font-mono text-xs">
                {origin}
              </span>
              {extra ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${origin}`}
                  onClick={() => void save(extras.filter((o) => o !== origin))}
                >
                  <XIcon aria-hidden />
                </Button>
              ) : (
                <Badge variant="outline">Site URL</Badge>
              )}
            </li>
          )
        })}
      </ul>
      <form
        noValidate
        className="flex flex-wrap items-start gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
      >
        <form.Field
          name="origin"
          validators={{
            onSubmit: ({ value }) =>
              /^https?:\/\/[^\s/]+/.test(value.trim())
                ? undefined
                : 'Use the form https://example.com.',
          }}
        >
          {(field) => (
            <Field className="min-w-56 flex-1">
              <FieldLabel className="sr-only">New origin</FieldLabel>
              <Input
                name={field.name}
                type="url"
                placeholder="https://www.example.com"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
              />
              <FieldErrors errors={field.state.meta.errors} />
            </Field>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" variant="outline" loading={isSubmitting}>
              Add
            </Button>
          )}
        </form.Subscribe>
      </form>
      {serverError && (
        <p role="alert" className="text-destructive-foreground text-sm">
          {serverError}
        </p>
      )}
    </section>
  )
}
