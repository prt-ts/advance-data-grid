"use client"

import { makeStyles, tokens } from "@fluentui/react-components"

import { useLongTextEditor, type AnyEditorProps } from "@/shared/popup-editors"
import type { BuiltInCellEditor } from "@/shared/resolve-cell-editor"

const useStyles = makeStyles({
  textarea: {
    boxSizing: "border-box",
    width: "288px",
    maxWidth: "100%",
    minHeight: "80px",
    resize: "both",
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    borderBottomColor: tokens.colorNeutralStrokeAccessible,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    font: "inherit",
    ":focus": {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorCompoundBrandStroke}`,
      outlineOffset: `calc(${tokens.strokeWidthThin} * -1)`,
    },
  },
  hint: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
})

function LongTextCellEditor(props: AnyEditorProps) {
  const styles = useStyles()
  const { textareaProps, change, hintId, hint } = useLongTextEditor(props)
  return (
    <>
      <textarea
        {...textareaProps}
        className={styles.textarea}
        onChange={(event) => change(event.target.value)}
      />
      <span id={hintId} className={styles.hint}>
        {hint}
      </span>
    </>
  )
}

/** Multi-line text in a popup; Alt+Enter adds a line. */
export const longTextCellEditor: BuiltInCellEditor = {
  component: LongTextCellEditor,
  placement: "popup",
}
