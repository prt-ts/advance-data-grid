import { makeStyles, tokens } from "@fluentui/react-components"

export const focusOutline = {
  outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
  outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
}

/** A bar over a scrolling block of code. */
export const useCodeStyles = makeStyles({
  header: {
    display: "flex",
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalM,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  text: {
    flexGrow: 1,
    minHeight: 0,
    margin: 0,
    overflow: "auto",
    padding: tokens.spacingHorizontalM,
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
    outlineStyle: "none",
    ":focus-visible": focusOutline,
  },
})
