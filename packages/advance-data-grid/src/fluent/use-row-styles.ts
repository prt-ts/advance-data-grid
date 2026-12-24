import { makeStyles, tokens } from "@fluentui/react-components"

const stripe =
  "linear-gradient(var(--data-grid-stripe), var(--data-grid-stripe))"
const line = `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`

/** What rows, header rows and skeleton rows look like, and the cells pinned in them. */
export const useRowStyles = makeStyles({
  // drawn over the row, so its cells keep the row's full height
  line: {
    "::after": {
      content: '""',
      position: "absolute",
      insetInline: 0,
      bottom: 0,
      borderBottom: line,
      pointerEvents: "none",
    },
  },
  // a variable, so cells that need an opaque background follow their row's
  row: {
    "--data-grid-row-background": tokens.colorNeutralBackground1,
    boxSizing: "border-box",
    backgroundColor: "var(--data-grid-row-background)",
  },
  stripedRow: {
    "--data-grid-row-stripe": stripe,
    backgroundImage: stripe,
  },
  stripedCell: { backgroundImage: stripe },
  // pinned cells cover the row's line and stripe
  pinnedCell: {
    borderBottom: line,
    backgroundColor: "var(--data-grid-row-background)",
    backgroundImage: "var(--data-grid-row-stripe, none)",
  },
})
