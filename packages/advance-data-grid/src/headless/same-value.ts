/** Whether two cell values are equal; Dates compare by time. */
export const sameValue = (a: unknown, b: unknown) =>
  Object.is(a, b) ||
  (a instanceof Date && b instanceof Date && a.getTime() === b.getTime())
