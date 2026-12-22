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
    slug: "column-pinning",
    title: "Column pinning",
    description:
      "Pin columns to the start or end. Pinned columns stay put while the middle scrolls sideways.",
  },
]
