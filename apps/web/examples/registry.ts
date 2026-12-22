export interface Example {
  slug: string
  title: string
  description: string
}

export const examples: readonly Example[] = [
  {
    slug: "basic-grid",
    title: "Basic grid",
    description:
      "100,000 sample orders with one column per data type, each formatted for your locale.",
  },
  {
    slug: "virtual-scrolling",
    title: "Virtual scrolling",
    description:
      "100,000 rows × 100 columns. Only the rows and columns on screen are drawn.",
  },
  {
    slug: "sorting",
    title: "Sorting",
    description:
      "Click a header to sort, Shift-click to sort by several columns. The sort state is held outside the Grid.",
  },
  {
    slug: "column-pinning",
    title: "Column pinning",
    description:
      "Pin columns to the start or end. Pinned columns stay put while the middle scrolls sideways.",
  },
  {
    slug: "loading-and-empty-states",
    title: "Loading and empty states",
    description:
      "The Loading Skeleton copies the real columns while rows load. Clear messages show when there are no rows or none match the filters.",
  },
]
