// One key per user-visible string. Add new keys here; translations replace them via the `text` option.
export const defaultDataGridText = {
  booleanTrue: "Yes",
  booleanFalse: "No",
  sortOrder: ({ index, count }: { index: number; count: number }) =>
    `Sort order ${index} of ${count}`,
  sparklineSummary: ({
    count,
    first,
    last,
    low,
    high,
  }: {
    count: number
    first: string
    last: string
    low: string
    high: string
  }) =>
    `Trend of ${count === 1 ? "1 value" : `${count} values`} from ${first} to ${last}, low ${low}, high ${high}`,
  sparklineEmpty: "No trend values",
}

export type DataGridText = typeof defaultDataGridText
