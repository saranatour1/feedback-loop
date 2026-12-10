import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { RequireAuth } from '~/components/require-auth'
import { SiteForm } from '~/components/site-form'
import { SitesTable } from '~/components/sites-table'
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

export const Route = createFileRoute('/sites/')({
  component: SitesPage,
})

function SitesPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <RequireAuth>
        <Sites />
      </RequireAuth>
    </main>
  )
}

function Sites() {
  const sites = useQuery(api.api.sites.list)
  const create = useMutation(api.api.sites.create)
  const navigate = useNavigate()

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-semibold text-2xl">Your sites</h1>
          <p className="text-muted-foreground">
            Add a site, put its widget or text link on the page, and read what
            people send.
          </p>
        </div>
        <Button variant="outline" render={<Link to="/inbox" />}>
          Inbox
        </Button>
      </header>

      <section className="flex flex-col gap-3">
        {sites === undefined ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : sites.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No sites yet</EmptyTitle>
              <EmptyDescription>
                Add your first site below to get its feedback link.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <SitesTable sites={sites} />
        )}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Add a site</CardTitle>
          <CardDescription>
            It gets a short code people text in, so their feedback lands here.
          </CardDescription>
        </CardHeader>
        <CardPanel>
          <SiteForm
            submitLabel="Add site"
            onSubmit={async (values) => {
              const siteId = await create(values)
              await navigate({ to: '/sites/$siteId', params: { siteId } })
            }}
          />
        </CardPanel>
      </Card>
    </>
  )
}
