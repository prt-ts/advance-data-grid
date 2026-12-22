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
      "Click a header to sort, Shift- or Ctrl/Cmd-click to sort by several columns. Pick the modifier and a column limit. The sort state is held outside the Grid.",
  },
  {
    slug: "column-pinning",
    title: "Column pinning",
    description:
      "Pin columns to the start or end. Pinned columns stay put while the middle scrolls sideways.",
  },
  {
    slug: "row-pinning",
    title: "Row pinning",
    description:
      "Pin rows to the top or bottom. Pinned rows stay visible while the rest scroll and keep their place when sorted.",
  },
  {
    slug: "sparklines",
    title: "Sparklines",
    description:
      "100,000 products with line, bar and area trend charts in cells. Each chart has a text summary for screen readers.",
  },
  {
    slug: "column-reordering",
    title: "Column reordering and hiding",
    description:
      "Drag a header, or focus it and press space then the arrow keys, to move a column. The Order column is locked. Tick boxes to show and hide columns.",
  },
  {
    slug: "cell-flash",
    title: "Cell flash",
    description:
      "Live prices tick every 400 ms. Changed cells flash, each column with its own timing.",
  },
  {
    slug: "tree-data",
    title: "Tree Data",
    description:
      "Rows with their own hierarchy, from sub-rows or a parent path. Expand, collapse and filter.",
  },
  {
    slug: "row-heights",
    title: "Row heights",
    description:
      "Fixed, per-row and measured row heights. The Body column wraps its text.",
  },
  {
    slug: "column-sizing",
    title: "Column sizing and density",
    description:
      "Drag a header edge to resize, double-click it to fit the content, and switch between compact, normal and comfortable density.",
  },
  {
    slug: "row-selection",
    title: "Row selection",
    description:
      "Tick rows, Shift-click a range, or select all rows or all rows matching the filter. Click a header to re-sort: the selection is kept.",
  },
  {
    slug: "loading-and-empty-states",
    title: "Loading and empty states",
    description:
      "The Loading Skeleton copies the real columns while rows load. Clear messages show when there are no rows or none match the filters.",
  },
  {
    slug: "filtering",
    title: "Condition Filter and quick search",
    description:
      "Filter each column with conditions that suit its data type, join two with AND or OR, or search every column at once.",
  },
  {
    slug: "keyboard-navigation",
    title: "Keyboard navigation",
    description:
      "Move through 100,000 orders with Excel's keys. One cell is in the tab order and focus follows it as it scrolls.",
  },
  {
    slug: "column-groups",
    title: "Column Groups",
    description:
      "Headers over three levels: halves, quarters and months. Collapse a quarter to its total. Drag a group header to move its columns together; a month only moves within its quarter.",
  },
]
