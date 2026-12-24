import { makeStyles, tokens } from "@fluentui/react-components"

const useStyles = makeStyles({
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

/** The line between pinned and scrolling columns. */
export function usePinnedEdgeClass(pinnedEdge: "start" | "end" | undefined) {
  const styles = useStyles()
  return pinnedEdge && styles[pinnedEdge]
}
