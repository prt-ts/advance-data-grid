import { makeStyles, mergeClasses, tokens } from "@fluentui/react-components"

const useStyles = makeStyles({
  bordered: {
    borderInlineEndWidth: tokens.strokeWidthThin,
    borderInlineEndStyle: "solid",
    borderInlineEndColor: tokens.colorNeutralStroke2,
  },
  start: {
    borderInlineEndWidth: tokens.strokeWidthThin,
    borderInlineEndStyle: "solid",
    borderInlineEndColor: tokens.colorNeutralStroke1,
  },
  end: {
    borderInlineStartWidth: tokens.strokeWidthThin,
    borderInlineStartStyle: "solid",
    borderInlineStartColor: tokens.colorNeutralStroke1,
  },
})

/** The line at a cell's end in a bordered Grid, and the one between pinned and scrolling columns. */
export function useCellEdgeClass(cellProps: {
  "data-pinned-edge": "start" | "end" | undefined
  "data-bordered": boolean | undefined
}) {
  const styles = useStyles()
  const pinnedEdge = cellProps["data-pinned-edge"]
  return mergeClasses(
    cellProps["data-bordered"] && styles.bordered,
    pinnedEdge && styles[pinnedEdge]
  )
}
