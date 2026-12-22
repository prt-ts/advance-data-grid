// One key per user-visible string. Add new keys here; translations replace them via the `text` option.
export const defaultDataGridText = {
  booleanTrue: "Yes",
  booleanFalse: "No",
  sortOrder: ({ index, count }: { index: number; count: number }) =>
    `Sort order ${index} of ${count}`,
}

export type DataGridText = typeof defaultDataGridText
