"use client"

import {
  Checkbox,
  makeStyles,
  Switch,
  tokens,
} from "@fluentui/react-components"
import {
  CalendarLtr16Regular,
  Checkmark16Regular,
  ChevronDown16Regular,
  ChevronLeft16Regular,
  ChevronRight16Regular,
  Clock16Regular,
  Dismiss12Regular,
  Dismiss16Regular,
  Star16Filled,
  Star16Regular,
  TextDescription16Regular,
} from "@fluentui/react-icons"

import type { CellEditorParts } from "@/shared/cell-editors/parts"

const focusRing = {
  outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
  outlineOffset: `calc(${tokens.strokeWidthThick} * -1)`,
}

const box = {
  boxSizing: "border-box",
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
  borderBottomColor: tokens.colorNeutralStrokeAccessible,
  borderRadius: tokens.borderRadiusMedium,
  backgroundColor: tokens.colorNeutralBackground1,
  color: tokens.colorNeutralForeground1,
} as const

const editing = {
  outline: `${tokens.strokeWidthThick} solid ${tokens.colorCompoundBrandStroke}`,
  outlineOffset: `calc(${tokens.strokeWidthThin} * -1)`,
}

const picked = {
  backgroundColor: tokens.colorBrandBackground,
  color: tokens.colorNeutralForegroundOnBrand,
}

const plainButton = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  margin: 0,
  padding: 0,
  border: "none",
  borderRadius: tokens.borderRadiusMedium,
  backgroundColor: "transparent",
  color: "inherit",
  font: "inherit",
  cursor: "pointer",
  ":hover": { backgroundColor: tokens.colorSubtleBackgroundHover },
} as const

const placeholder = {
  color: tokens.colorNeutralForeground4,
  opacity: 1,
}

const useClasses = makeStyles({
  inlineInput: {
    boxSizing: "border-box",
    width: "100%",
    minWidth: 0,
    height: "100%",
    margin: 0,
    padding: 0,
    border: "none",
    outlineStyle: "none",
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    textAlign: "inherit",
    "::placeholder": placeholder,
    '&[aria-invalid="true"]': { color: tokens.colorStatusDangerForeground1 },
  },
  inlineRow: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    width: "100%",
    minWidth: 0,
    height: "100%",
  },
  affix: { flexShrink: 0, color: tokens.colorNeutralForeground3 },
  colourSwatch: {
    boxSizing: "border-box",
    flexShrink: 0,
    width: "20px",
    height: "20px",
    padding: 0,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusSmall,
    backgroundColor: "transparent",
    cursor: "pointer",
  },
  rating: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXXS,
    height: "100%",
    outlineStyle: "none",
  },
  ratingStar: {
    display: "inline-flex",
    color: tokens.colorNeutralForeground3,
    cursor: "pointer",
    "&[data-filled]": { color: tokens.colorCompoundBrandForeground1 },
  },
  textarea: {
    ...box,
    width: "288px",
    // fills the popup of a wider column
    minWidth: "100%",
    maxWidth: "100%",
    minHeight: "80px",
    resize: "both",
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
    font: "inherit",
    "::placeholder": placeholder,
    ":focus": editing,
  },
  field: {
    ...box,
    width: "100%",
    minWidth: 0,
    height: "32px",
    margin: 0,
    paddingBlock: 0,
    paddingInline: tokens.spacingHorizontalS,
    font: "inherit",
    "::placeholder": placeholder,
    ":focus": editing,
    '&[aria-invalid="true"]': {
      border: `${tokens.strokeWidthThin} solid ${tokens.colorStatusDangerBorder2}`,
      color: tokens.colorStatusDangerForeground1,
    },
  },
  hint: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  status: {
    paddingInline: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    ":empty": { display: "none" },
  },
  calendar: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalXS,
  },
  calendarHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacingHorizontalS,
  },
  monthButton: { ...plainButton, width: "28px", height: "28px" },
  monthName: { fontWeight: tokens.fontWeightSemibold },
  calendarTable: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "center",
  },
  weekday: {
    width: "32px",
    height: "32px",
    padding: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightRegular,
  },
  day: { padding: 0 },
  dayButton: {
    ...plainButton,
    width: "32px",
    height: "32px",
    fontVariantNumeric: "tabular-nums",
    ":focus-visible": focusRing,
    "&[data-outside]": { color: tokens.colorNeutralForeground3 },
    "&[data-selected]": picked,
  },
  timeList: {
    display: "flex",
    flexDirection: "column",
    maxHeight: "192px",
    overflowY: "auto",
  },
  timeOption: {
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
    borderRadius: tokens.borderRadiusMedium,
    fontVariantNumeric: "tabular-nums",
    outlineStyle: "none",
    cursor: "default",
    ":hover": { backgroundColor: tokens.colorSubtleBackgroundHover },
    ":focus-visible": focusRing,
    '&[aria-selected="true"]': picked,
  },
  optionList: {
    display: "flex",
    flexDirection: "column",
    minWidth: "160px",
    maxHeight: "224px",
    overflowY: "auto",
    // the active option shows where the focus is
    outlineStyle: "none",
  },
  option: {
    display: "flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalXS,
    paddingInline: tokens.spacingHorizontalS,
    borderRadius: tokens.borderRadiusMedium,
    cursor: "default",
    "&[data-active]": {
      backgroundColor: tokens.colorSubtleBackgroundHover,
      // the only mark of the active option in high contrast
      outline: `${tokens.strokeWidthThin} solid ${tokens.colorTransparentStrokeInteractive}`,
      outlineOffset: `calc(${tokens.strokeWidthThin} * -1)`,
    },
    '&[aria-selected="true"]': { fontWeight: tokens.fontWeightSemibold },
  },
  clearOption: {
    // stays in view under a long list
    position: "sticky",
    bottom: 0,
    marginTop: tokens.spacingVerticalS,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: `0 calc(${tokens.spacingVerticalXS} * -1) 0 ${tokens.colorNeutralBackground1}`,
    color: tokens.colorNeutralForeground2,
    "::before": {
      content: '""',
      position: "absolute",
      insetInline: 0,
      top: `calc(${tokens.spacingVerticalXS} * -1)`,
      borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
  },
  tagBox: {
    ...box,
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    minWidth: "100%",
    maxWidth: "320px",
    padding: tokens.spacingVerticalXS,
    ":focus-within": editing,
  },
  tag: {
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS,
    paddingBlock: tokens.spacingVerticalXXS,
    paddingInline: tokens.spacingHorizontalSNudge,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorTransparentStroke}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
    fontSize: tokens.fontSizeBase200,
  },
  tagRemove: { ...plainButton, ":focus-visible": focusRing },
  tagInput: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: "80px",
    height: "24px",
    margin: 0,
    paddingBlock: 0,
    paddingInline: tokens.spacingHorizontalXS,
    border: "none",
    outlineStyle: "none",
    backgroundColor: "transparent",
    color: "inherit",
    font: "inherit",
    "::placeholder": placeholder,
  },
  // keeps the row's height: Fluent's indicators have a margin of 8px
  toggle: { flexShrink: 0, marginBlock: "-8px" },
})

/** What the Fluent Grid brings to the built-in Cell Editors. */
export const cellEditorParts: CellEditorParts = {
  useClasses,
  Checkbox: function CellCheckbox({ label, checked, onCheckedChange }) {
    return (
      <Checkbox
        tabIndex={-1}
        aria-label={label}
        className={useClasses().toggle}
        checked={checked}
        onChange={(_, data) => onCheckedChange(data.checked === true)}
      />
    )
  },
  Switch: function CellSwitch({ label, checked, onCheckedChange }) {
    return (
      <Switch
        tabIndex={-1}
        aria-label={label}
        className={useClasses().toggle}
        checked={checked}
        onChange={(_, data) => onCheckedChange(data.checked)}
      />
    )
  },
  Star: ({ filled }) => (filled ? <Star16Filled /> : <Star16Regular />),
  PreviousMonth: ({ rtl }) =>
    rtl ? <ChevronRight16Regular /> : <ChevronLeft16Regular />,
  NextMonth: ({ rtl }) =>
    rtl ? <ChevronLeft16Regular /> : <ChevronRight16Regular />,
  Selected: ({ visible }) => (
    <Checkmark16Regular
      style={visible ? undefined : { visibility: "hidden" }}
    />
  ),
  RemoveTag: () => <Dismiss12Regular />,
  Clear: () => <Dismiss16Regular />,
  icons: {
    options: <ChevronDown16Regular />,
    date: <CalendarLtr16Regular />,
    time: <Clock16Regular />,
    longText: <TextDescription16Regular />,
  },
}
