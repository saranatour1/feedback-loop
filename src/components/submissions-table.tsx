import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import { useMutation } from 'convex/react'
import { useMemo, useState } from 'react'
import { api } from '../../convex/_generated/api'
import type { Doc, Id } from '../../convex/_generated/dataModel'
import { CategoryBadge } from '~/components/category-badge'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~/components/ui/table'
import { Tooltip, TooltipPopup, TooltipTrigger } from '~/components/ui/tooltip'
import { cn } from '~/lib/utils'

type Row = Doc<'submissions'> & { siteName: string }

const received = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

// Messages longer than this start collapsed.
const previewLength = 220

// Module scope keeps features and columns stable across renders, which
// TanStack Table v9 relies on to avoid rebuilding row models.
const features = tableFeatures({})
const column = createColumnHelper<typeof features, Row>()
const columns = column.columns([
  column.accessor('email', {
    header: 'From',
    cell: ({ row }) => <Sender row={row.original} />,
  }),
  column.accessor('category', {
    header: 'Type',
    cell: ({ getValue }) => <CategoryBadge category={getValue()} />,
  }),
  column.accessor('text', {
    header: 'Message',
    cell: ({ getValue }) => <MessageText text={getValue()} />,
  }),
  column.accessor('_creationTime', {
    header: 'Received',
    cell: ({ getValue }) => (
      <span className="whitespace-nowrap text-muted-foreground tabular-nums">
        {received.format(getValue())}
      </span>
    ),
  }),
  column.display({
    id: 'actions',
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <ReadToggle
        submissionId={row.original._id}
        unread={row.original.unread}
      />
    ),
  }),
])

export function SubmissionsTable({
  submissions,
  siteNames,
}: {
  submissions: ReadonlyArray<Doc<'submissions'>>
  siteNames: ReadonlyMap<Id<'sites'>, string>
}) {
  const data = useMemo(
    () =>
      submissions.map((submission) => ({
        ...submission,
        siteName: siteNames.get(submission.siteId) ?? 'Unknown site',
      })),
    [submissions, siteNames],
  )
  const table = useTable({ features, columns, data })
  return (
    <Table>
      <TableHeader>
        {table.getHeaderGroups().map((group) => (
          <TableRow key={group.id}>
            {group.headers.map((header) => (
              <TableHead key={header.id}>
                {header.isPlaceholder ? null : (
                  <table.FlexRender header={header} />
                )}
              </TableHead>
            ))}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.map((row) => (
          <TableRow key={row.id} className="align-top">
            {row.getAllCells().map((cell) => (
              <TableCell key={cell.id}>
                <table.FlexRender cell={cell} />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function Sender({ row }: { row: Row }) {
  const page = row.pageUrl ? pageLabel(row.pageUrl) : null
  const { person } = row
  const name = person?.name
  const id = person?.id
  const emailLink = row.email && (
    <a
      href={`mailto:${row.email}`}
      className="truncate underline-offset-4 hover:underline"
    >
      {row.email}
    </a>
  )
  return (
    <div className="flex min-w-48 items-start gap-2">
      <span
        className={cn(
          'mt-1.5 size-2 shrink-0 rounded-full',
          row.unread ? 'bg-info' : 'bg-transparent',
        )}
      />
      <span className="sr-only">{row.unread ? 'Unread. ' : ''}</span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span
          className={cn(
            'flex min-w-0 items-center gap-1.5',
            row.unread && 'font-semibold',
          )}
        >
          {name ? (
            <span className="truncate">{name}</span>
          ) : (
            (emailLink ?? (
              <span>{person ? 'Signed-in visitor' : 'Anonymous'}</span>
            ))
          )}
          {person && <SignedInBadge />}
        </span>
        {(id || (name && emailLink)) && (
          <span className="flex min-w-0 gap-2 text-muted-foreground text-xs">
            {name && emailLink}
            {id && <span className="truncate font-mono">ID {id}</span>}
          </span>
        )}
        {person?.fields && (
          <ul className="flex flex-wrap gap-1 py-0.5">
            {person.fields.map(({ key, value }) => (
              <li key={key}>
                <Badge variant="outline" size="sm" className="max-w-48">
                  <span className="truncate">
                    <span className="text-muted-foreground">{key}</span> {value}
                  </span>
                </Badge>
              </li>
            ))}
          </ul>
        )}
        <span className="truncate text-muted-foreground text-xs">
          {row.siteName}
          {page && (
            <>
              {' · '}
              <a
                href={row.pageUrl}
                target="_blank"
                rel="noreferrer"
                className="underline-offset-4 hover:underline"
              >
                {page}
              </a>
            </>
          )}
        </span>
      </div>
    </div>
  )
}

// The person comes from the site's own page, which anyone can edit in their
// browser, so it's labeled as a claim rather than shown as fact.
function SignedInBadge() {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Badge
            variant="secondary"
            size="sm"
            render={<button type="button" />}
            className="font-normal"
          />
        }
      >
        Signed in
      </TooltipTrigger>
      <TooltipPopup className="max-w-64">
        Your site passed in who was signed in. It isn't verified, so treat it as
        a hint.
      </TooltipPopup>
    </Tooltip>
  )
}

function pageLabel(pageUrl: string) {
  try {
    const url = new URL(pageUrl)
    return url.pathname === '/' ? url.host : url.pathname
  } catch {
    return null
  }
}

function MessageText({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false)
  const long = text.length > previewLength
  return (
    <div className="flex min-w-56 max-w-xl flex-col items-start gap-1">
      <p
        className={cn(
          'whitespace-pre-wrap break-words',
          long && !expanded && 'line-clamp-3',
        )}
      >
        {text}
      </p>
      {long && (
        <Button
          variant="link"
          size="xs"
          className="px-0"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Show less' : 'Show all'}
        </Button>
      )}
    </div>
  )
}

function ReadToggle({
  submissionId,
  unread,
}: {
  submissionId: Id<'submissions'>
  unread: boolean
}) {
  const setUnread = useMutation(api.api.feedback.setUnread)
  const [pending, setPending] = useState(false)
  return (
    <Button
      variant="ghost"
      size="sm"
      loading={pending}
      onClick={() => {
        setPending(true)
        void setUnread({ submissionId, unread: !unread }).finally(() =>
          setPending(false),
        )
      }}
    >
      {unread ? 'Mark read' : 'Mark unread'}
    </Button>
  )
}
