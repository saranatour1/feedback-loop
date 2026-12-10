import {
  BugIcon,
  LightbulbIcon,
  MessageSquareIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { BadgeProps } from '~/components/ui/badge'
import type { Category } from '~/lib/categories'
import { Badge } from '~/components/ui/badge'
import { categoryLabels } from '~/lib/categories'

// Fills were checked for color-blind separation in this order (critical, bug,
// feature, feedback) against both surfaces. Dark mode uses its own steps of
// the same hues because the light ones are too bright on a dark card.
export const categoryStyles: Record<
  Category,
  { icon: LucideIcon; badge: BadgeProps['variant']; fill: string }
> = {
  critical: {
    icon: TriangleAlertIcon,
    badge: 'error',
    fill: 'bg-destructive dark:bg-red-700',
  },
  bug: {
    icon: BugIcon,
    badge: 'warning',
    fill: 'bg-warning dark:bg-amber-600',
  },
  feature: { icon: LightbulbIcon, badge: 'info', fill: 'bg-info' },
  feedback: {
    icon: MessageSquareIcon,
    badge: 'success',
    fill: 'bg-success dark:bg-emerald-600',
  },
}

export function CategoryBadge({ category }: { category: Category }) {
  const { icon: Icon, badge } = categoryStyles[category]
  return (
    <Badge variant={badge}>
      <Icon aria-hidden />
      {categoryLabels[category]}
    </Badge>
  )
}
