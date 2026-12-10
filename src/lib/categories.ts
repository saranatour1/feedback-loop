// Mirrors the category union in convex/features/feedback/validators.ts. The
// Convex function types reject anything that drifts from it.
export const categories = ['critical', 'bug', 'feature', 'feedback'] as const

export type Category = (typeof categories)[number]

export const categoryLabels: Record<Category, string> = {
  critical: 'Critical issue',
  bug: 'Bug report',
  feature: 'Feature request',
  feedback: 'Feedback',
}

export function isCategory(value: unknown): value is Category {
  return (
    typeof value === 'string' &&
    (categories as ReadonlyArray<string>).includes(value)
  )
}
