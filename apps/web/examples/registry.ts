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
    slug: "column-sizing",
    title: "Column sizing and density",
    description:
      "Drag a header edge to resize, double-click it to fit the content, and switch between compact, normal and comfortable density.",
  },
]
