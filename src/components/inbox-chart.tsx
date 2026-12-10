import type { Category } from '~/lib/categories'
import { categoryStyles } from '~/components/category-badge'
import { Tooltip, TooltipPopup, TooltipTrigger } from '~/components/ui/tooltip'
import { categories, categoryLabels } from '~/lib/categories'
import { cn } from '~/lib/utils'

export type ChartDay = { start: number } & Record<Category, number>

const plotHeight = 220
const dayNumber = new Intl.DateTimeFormat(undefined, { day: 'numeric' })
const fullDay = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
})
const count = new Intl.NumberFormat()

const dayTotal = (day: ChartDay) =>
  categories.reduce((sum, category) => sum + day[category], 0)

// Rounds the axis up to 2, 5 or 10 times a power of ten, so the midline tick
// is a clean number too.
function axisMax(value: number) {
  if (value <= 4) return 4
  const step = 10 ** Math.floor(Math.log10(value))
  const leading = value / step
  return (leading <= 2 ? 2 : leading <= 5 ? 5 : 10) * step
}

export function InboxChart({ days }: { days: ReadonlyArray<ChartDay> }) {
  const max = axisMax(Math.max(0, ...days.map(dayTotal)))
  const ticks = [max, max / 2, 0]
  const totals = Object.fromEntries(
    categories.map((category) => [
      category,
      days.reduce((sum, day) => sum + day[category], 0),
    ]),
  ) as Record<Category, number>

  return (
    <figure className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {categories.map((category) => (
          <li key={category} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className={cn(
                'size-2.5 rounded-[2px]',
                categoryStyles[category].fill,
              )}
            />
            <span className="text-muted-foreground">
              {categoryLabels[category]}
            </span>
            <span className="font-medium">
              {count.format(totals[category])}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex gap-2">
        <div
          aria-hidden
          className="relative w-6 shrink-0 text-right text-muted-foreground text-xs tabular-nums"
          style={{ height: plotHeight }}
        >
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: `${(1 - tick / max) * 100}%` }}
            >
              {count.format(tick)}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="relative" style={{ height: plotHeight }}>
            {ticks.map((tick) => (
              <span
                key={tick}
                aria-hidden
                className="absolute inset-x-0 h-px bg-border"
                style={{ top: `${(1 - tick / max) * 100}%` }}
              />
            ))}
            <div className="absolute inset-0 flex">
              {days.map((day) => (
                <DayColumn key={day.start} day={day} max={max} />
              ))}
            </div>
          </div>
          <div
            aria-hidden
            className="flex text-muted-foreground text-xs tabular-nums"
          >
            {days.map((day) => (
              <span key={day.start} className="flex-1 text-center">
                {dayNumber.format(day.start)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* A wrapper, because a table grows to fit its cells and would ignore
          sr-only's 1px width. */}
      <div className="sr-only">
        <table>
          <caption>Messages per day</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              {categories.map((category) => (
                <th key={category} scope="col">
                  {categoryLabels[category]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.start}>
                <th scope="row">{fullDay.format(day.start)}</th>
                {categories.map((category) => (
                  <td key={category}>{day[category]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  )
}

function DayColumn({ day, max }: { day: ChartDay; max: number }) {
  const total = dayTotal(day)
  const shown = categories.filter((category) => day[category] > 0)
  const top = shown.at(-1)

  return (
    <Tooltip>
      <TooltipTrigger
        // The whole slot is the hit target, not just the painted bar.
        className="group flex h-full flex-1 cursor-default flex-col items-center justify-end rounded-sm px-px outline-none focus-visible:bg-accent"
        aria-label={`${fullDay.format(day.start)}: ${total} messages`}
      >
        {total > 0 && (
          <span className="pb-1 text-muted-foreground text-xs tabular-nums">
            {count.format(total)}
          </span>
        )}
        <span className="flex w-full max-w-6 flex-col-reverse transition-opacity group-hover:opacity-80">
          {shown.map((category, i) => (
            <span
              key={category}
              className={cn(
                categoryStyles[category].fill,
                // The 2px gap between segments comes out of each segment's own
                // height, so the stack stays true to the axis.
                i > 0 && 'border-transparent border-b-2 bg-clip-padding',
                category === top && 'rounded-t-[4px]',
              )}
              // A one-message day still shows above its 2px gap.
              style={{
                height: Math.max(
                  i > 0 ? 4 : 2,
                  (day[category] / max) * plotHeight,
                ),
              }}
            />
          ))}
        </span>
      </TooltipTrigger>
      <TooltipPopup>
        <div className="flex flex-col gap-1 py-0.5">
          <span className="font-medium">{fullDay.format(day.start)}</span>
          {categories.map((category) => (
            <span key={category} className="flex items-center gap-2">
              <span
                aria-hidden
                className={cn(
                  'h-0.5 w-3 rounded-full',
                  categoryStyles[category].fill,
                )}
              />
              <span className="min-w-5 font-semibold tabular-nums">
                {count.format(day[category])}
              </span>
              <span className="text-muted-foreground">
                {categoryLabels[category]}
              </span>
            </span>
          ))}
        </div>
      </TooltipPopup>
    </Tooltip>
  )
}
