import { Link, createFileRoute } from '@tanstack/react-router'
import { useMutation, usePaginatedQuery, useQuery } from 'convex/react'
import { ConvexError } from 'convex/values'
import { useMemo, useState } from 'react'
import { api } from '../../convex/_generated/api'
import type { FunctionReturnType } from 'convex/server'
import type { ReactNode } from 'react'
import type { Id } from '../../convex/_generated/dataModel'
import type { Category } from '~/lib/categories'
import { categoryStyles } from '~/components/category-badge'
import { InboxChart } from '~/components/inbox-chart'
import { RequireAuth } from '~/components/require-auth'
import { SubmissionsTable } from '~/components/submissions-table'
import { Button } from '~/components/ui/button'
import {
  Card,
  CardDescription,
  CardHeader,
  CardPanel,
  CardTitle,
} from '~/components/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '~/components/ui/empty'
import { Label } from '~/components/ui/label'
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select'
import { Switch } from '~/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group'
import { categories, categoryLabels, isCategory } from '~/lib/categories'
import { cn } from '~/lib/utils'

type InboxSearch = {
  site?: string
  category?: Category
  unread?: boolean
}

export const Route = createFileRoute('/inbox')({
  validateSearch: (search: Record<string, unknown>): InboxSearch => ({
    site:
      typeof search.site === 'string' && search.site ? search.site : undefined,
    category: isCategory(search.category) ? search.category : undefined,
    unread: search.unread === true || search.unread === 'true' || undefined,
  }),
  component: InboxPage,
})

type Stats = FunctionReturnType<typeof api.api.feedback.stats>
type Site = FunctionReturnType<typeof api.api.sites.list>[number]

const chartDays = 14
const pageSize = 25
const allSites = 'all'
const allCategories = 'all'
// Each markAllRead call handles a bounded batch; this caps one click's work.
const maxMarkBatches = 25

const count = new Intl.NumberFormat()
const change = new Intl.NumberFormat(undefined, {
  style: 'percent',
  signDisplay: 'exceptZero',
  maximumFractionDigits: 0,
})
const range = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
})

function InboxPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <RequireAuth>
        <Inbox />
      </RequireAuth>
    </main>
  )
}

function Inbox() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const sites = useQuery(api.api.sites.list)

  // Only filter by a site the signed-in user owns; a stale or edited link
  // falls back to every site instead of failing the page.
  const site = sites?.find((s) => s._id === search.site)
  const siteId = site?._id

  if (sites === undefined) {
    return <p className="text-muted-foreground">Loading…</p>
  }

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-semibold text-2xl">Inbox</h1>
          <p className="text-muted-foreground">
            Messages people send from the widget on your sites.
          </p>
        </div>
        {sites.length > 0 && (
          <SiteFilter
            sites={sites}
            value={siteId}
            onChange={(next) =>
              void navigate({ search: (prev) => ({ ...prev, site: next }) })
            }
          />
        )}
      </header>

      {sites.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Add a site first</EmptyTitle>
            <EmptyDescription>
              Each site gets a widget snippet. Messages sent from it land here.
            </EmptyDescription>
          </EmptyHeader>
          <Button render={<Link to="/sites" />}>Add a site</Button>
        </Empty>
      ) : (
        <>
          <Overview sites={sites} siteId={siteId} />
          <Messages
            sites={sites}
            siteId={siteId}
            category={search.category}
            unreadOnly={search.unread === true}
          />
        </>
      )}
    </>
  )
}

function SiteFilter({
  sites,
  value,
  onChange,
}: {
  sites: ReadonlyArray<Site>
  value: Id<'sites'> | undefined
  onChange: (siteId: Id<'sites'> | undefined) => void
}) {
  const items = [
    { value: allSites, label: 'All sites' },
    ...sites.map((s) => ({ value: s._id, label: s.name })),
  ]
  return (
    <Select
      items={items}
      value={value ?? allSites}
      onValueChange={(next) => {
        const match = sites.find((s) => s._id === next)
        onChange(match?._id)
      }}
    >
      <SelectTrigger className="w-56" aria-label="Site">
        <SelectValue />
      </SelectTrigger>
      <SelectPopup>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  )
}

function Overview({
  sites,
  siteId,
}: {
  sites: ReadonlyArray<Site>
  siteId: Id<'sites'> | undefined
}) {
  // Local midnights for the last 14 days plus tomorrow's, worked out once
  // because queries can't read the clock.
  const [dayStarts] = useState(() => {
    const now = new Date()
    return Array.from({ length: chartDays + 1 }, (_, i) =>
      new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - chartDays + 1 + i,
      ).getTime(),
    )
  })
  const live = useQuery(api.api.feedback.stats, { siteId, dayStarts })
  // Keep showing the last numbers while a new site's load, so the page
  // doesn't jump.
  const [stats, setStats] = useState<Stats | undefined>(live)
  if (live !== undefined && live !== stats) setStats(live)

  if (stats === undefined) {
    return <p className="text-muted-foreground">Loading numbers…</p>
  }
  return (
    <div
      className={cn(
        'flex flex-col gap-4 transition-opacity',
        live === undefined && 'opacity-64',
      )}
    >
      <Kpis stats={stats} sites={sites} siteId={siteId} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card>
          <CardHeader>
            <CardTitle>Messages per day</CardTitle>
            <CardDescription>
              {range.formatRange(dayStarts[0], dayStarts[chartDays] - 1)}, by
              type
            </CardDescription>
          </CardHeader>
          <CardPanel>
            <InboxChart days={stats.days} />
          </CardPanel>
        </Card>
        <UnreadBreakdown stats={stats} sites={sites} siteId={siteId} />
      </div>
    </div>
  )
}

function plus(value: number, capped: boolean) {
  return capped ? `${count.format(value)}+` : count.format(value)
}

function Kpis({
  stats,
  sites,
  siteId,
}: {
  stats: Stats
  sites: ReadonlyArray<Site>
  siteId: Id<'sites'> | undefined
}) {
  const totals = stats.days.map((day) =>
    categories.reduce((sum, category) => sum + day[category], 0),
  )
  const thisWeek = totals.slice(-7).reduce((a, b) => a + b, 0)
  const lastWeek = totals.slice(0, -7).reduce((a, b) => a + b, 0)
  const sitesWithUnread = stats.unreadBySite.filter((s) => s.count > 0).length
  const CriticalIcon = categoryStyles.critical.icon

  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Kpi label="Unread" value={plus(stats.unread.total, stats.capped)}>
        {siteId ? 'On this site' : 'Across all sites'}
      </Kpi>
      <Kpi
        label="Critical unread"
        value={plus(stats.unread.critical, stats.capped)}
      >
        {stats.unread.critical > 0 ? (
          <Link
            to="/inbox"
            search={(prev) => ({
              ...prev,
              category: 'critical' as const,
              unread: true,
            })}
            className="inline-flex items-center gap-1 text-destructive-foreground underline-offset-4 hover:underline"
          >
            <CriticalIcon aria-hidden className="size-3.5" />
            Review now
          </Link>
        ) : (
          'Nothing urgent'
        )}
      </Kpi>
      <Kpi label="Last 7 days" value={plus(thisWeek, stats.capped)}>
        {lastWeek > 0
          ? `${change.format((thisWeek - lastWeek) / lastWeek)} vs the 7 days before`
          : 'None the 7 days before'}
      </Kpi>
      <Kpi
        label="Sites with unread"
        value={`${count.format(sitesWithUnread)} of ${count.format(sites.length)}`}
      >
        {stats.capped
          ? 'Counts stop at 1,000'
          : sitesWithUnread === 0
            ? 'All caught up'
            : 'Pick a site above to focus'}
      </Kpi>
    </dl>
  )
}

function Kpi({
  label,
  value,
  children,
}: {
  label: string
  value: string
  children: ReactNode
}) {
  return (
    <Card>
      <CardPanel className="flex flex-col gap-1">
        <dt className="text-muted-foreground text-sm">{label}</dt>
        <dd className="font-semibold text-3xl">{value}</dd>
        <dd className="text-muted-foreground text-sm">{children}</dd>
      </CardPanel>
    </Card>
  )
}

function UnreadBreakdown({
  stats,
  sites,
  siteId,
}: {
  stats: Stats
  sites: ReadonlyArray<Site>
  siteId: Id<'sites'> | undefined
}) {
  const bySite = sites
    .map((s) => ({
      site: s,
      count: stats.unreadBySite.find((u) => u.siteId === s._id)?.count ?? 0,
    }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
  const most = Math.max(1, ...categories.map((c) => stats.unread[c]))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Unread</CardTitle>
        <CardDescription>Pick a type to filter the list below.</CardDescription>
      </CardHeader>
      <CardPanel className="flex flex-col gap-5">
        <ul className="flex flex-col gap-1">
          {categories.map((category) => {
            const { icon: Icon, fill } = categoryStyles[category]
            return (
              <li key={category}>
                <Link
                  to="/inbox"
                  search={(prev) => ({ ...prev, category, unread: true })}
                  className="flex flex-col gap-1.5 rounded-lg px-2 py-1.5 hover:bg-accent"
                >
                  <span className="flex items-center gap-2 text-sm">
                    <Icon
                      aria-hidden
                      className="size-4 text-muted-foreground"
                    />
                    <span className="flex-1">{categoryLabels[category]}</span>
                    <span className="font-medium tabular-nums">
                      {count.format(stats.unread[category])}
                    </span>
                  </span>
                  <span className="h-1 rounded-full bg-muted">
                    <span
                      className={cn('block h-full rounded-full', fill)}
                      style={{
                        width: `${(stats.unread[category] / most) * 100}%`,
                      }}
                    />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
        {siteId === undefined && bySite.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className="px-2 font-medium text-sm">By site</p>
            <ul className="flex flex-col">
              {bySite.map(({ site, count: unread }) => (
                <li key={site._id}>
                  <Link
                    to="/inbox"
                    search={(prev) => ({ ...prev, site: site._id })}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-accent"
                  >
                    <span className="flex-1 truncate">{site.name}</span>
                    <span className="font-medium tabular-nums">
                      {count.format(unread)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardPanel>
    </Card>
  )
}

function Messages({
  sites,
  siteId,
  category,
  unreadOnly,
}: {
  sites: ReadonlyArray<Site>
  siteId: Id<'sites'> | undefined
  category: Category | undefined
  unreadOnly: boolean
}) {
  const navigate = Route.useNavigate()
  const { results, status, loadMore } = usePaginatedQuery(
    api.api.feedback.listSubmissions,
    { siteId, category, unreadOnly },
    { initialNumItems: pageSize },
  )
  const siteNames = useMemo(
    () => new Map(sites.map((s) => [s._id, s.name])),
    [sites],
  )

  return (
    <section className="flex flex-col gap-3" aria-labelledby="messages-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="messages-title" className="font-semibold text-lg">
          Messages
        </h2>
        <MarkAllRead siteId={siteId} category={category} />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <ToggleGroup
          variant="outline"
          size="sm"
          aria-label="Type"
          value={[category ?? allCategories]}
          onValueChange={(next) => {
            const picked = next.at(0)
            // Pressing the active item again would clear the group; keep it.
            if (picked === undefined) return
            void navigate({
              search: (prev) => ({
                ...prev,
                category: isCategory(picked) ? picked : undefined,
              }),
            })
          }}
        >
          <ToggleGroupItem value={allCategories}>All</ToggleGroupItem>
          {categories.map((c) => {
            const Icon = categoryStyles[c].icon
            return (
              <ToggleGroupItem key={c} value={c}>
                <Icon aria-hidden />
                {/* Icons alone on phones keep the row on one line. */}
                <span className="max-sm:sr-only">{categoryLabels[c]}</span>
              </ToggleGroupItem>
            )
          })}
        </ToggleGroup>
        <Label>
          <Switch
            checked={unreadOnly}
            onCheckedChange={(checked) =>
              void navigate({
                search: (prev) => ({ ...prev, unread: checked || undefined }),
              })
            }
          />
          Unread only
        </Label>
      </div>

      {status === 'LoadingFirstPage' ? (
        <p className="text-muted-foreground">Loading messages…</p>
      ) : results.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {category || unreadOnly ? 'Nothing matches' : 'No messages yet'}
            </EmptyTitle>
            <EmptyDescription>
              {category || unreadOnly
                ? 'Try another type, or turn off Unread only.'
                : 'Add the widget to a site from its page. Messages show up here as they arrive.'}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card>
          <SubmissionsTable submissions={results} siteNames={siteNames} />
        </Card>
      )}

      {(status === 'CanLoadMore' || status === 'LoadingMore') && (
        <Button
          variant="outline"
          className="self-center"
          loading={status === 'LoadingMore'}
          onClick={() => loadMore(pageSize)}
        >
          Load more
        </Button>
      )}
    </section>
  )
}

function MarkAllRead({
  siteId,
  category,
}: {
  siteId: Id<'sites'> | undefined
  category: Category | undefined
}) {
  const markAllRead = useMutation(api.api.feedback.markAllRead)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async () => {
    setPending(true)
    setError(null)
    try {
      for (let batch = 0; batch < maxMarkBatches; batch++) {
        const { more } = await markAllRead({ siteId, category })
        if (!more) break
      }
    } catch (err) {
      setError(
        err instanceof ConvexError
          ? String(err.data)
          : 'Could not mark them read. Try again.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex items-center gap-3">
      {error && (
        <p role="alert" className="text-destructive-foreground text-sm">
          {error}
        </p>
      )}
      <Button variant="outline" loading={pending} onClick={() => void run()}>
        {category ? 'Mark these read' : 'Mark all read'}
      </Button>
    </div>
  )
}
