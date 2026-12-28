export const rowSelectionColumnId = "select"
export const rowDragColumnId = "drag"

/** Whether the column holds the Grid's own controls, not data. */
export const isControlColumn = (columnId: string | undefined) =>
  columnId === rowSelectionColumnId || columnId === rowDragColumnId
