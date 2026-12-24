"use client"

import {
  Button,
  Caption1,
  Card,
  CardHeader,
  Checkbox,
  Dropdown,
  Input,
  makeStyles,
  mergeClasses,
  Option,
  Radio,
  Select,
  Subtitle2,
  tokens,
} from "@fluentui/react-components"
import {
  createRowSelectionColumn,
  createAsyncPickerCellEditor,
  DataGrid,
  DataGridBody,
  DataGridCsvExportMenu,
  DataGridHeader,
  DataGridRoot,
  sparklineCell,
  useDataGrid,
} from "@prt-ts/advance-data-grid/fluent"
import { DataWrangler } from "@prt-ts/advance-data-grid/fluent/wrangler"
import { createElement, type ComponentProps, type ComponentType } from "react"
import { ResponsiveContainer } from "recharts"

import { useFluentTheme } from "@/components/fluent/theme"
import {
  elements,
  ExampleUiContext,
  type ChartCardProps,
  type ExampleUi,
  type OptionPickerProps,
  type PartName,
  type Parts,
} from "@/examples/ui"

const column = { display: "flex", flexDirection: "column" } as const
const fillColumn = { ...column, flexGrow: 1, minWidth: 0 } as const
const row = { display: "flex", alignItems: "center" } as const
const hidden = {
  position: "absolute",
  width: "1px",
  height: "1px",
  margin: "-1px",
  padding: 0,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const
const muted = { color: tokens.colorNeutralForeground2 } as const
const strong = { fontWeight: tokens.fontWeightSemibold } as const
const mono = {
  fontFamily: tokens.fontFamilyMonospace,
  fontSize: tokens.fontSizeBase200,
} as const
const bordered = {
  border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  borderRadius: tokens.borderRadiusMedium,
} as const
const bare = {
  boxSizing: "border-box",
  width: "100%",
  border: "none",
  backgroundColor: "transparent",
  color: "inherit",
  font: "inherit",
  outlineStyle: "none",
} as const
const list = { margin: 0, padding: 0, listStyleType: "none" } as const
const grid = {
  display: "grid",
  margin: 0,
  columnGap: tokens.spacingHorizontalL,
  rowGap: tokens.spacingVerticalXS,
} as const

const useStyles = makeStyles({
  Page: { ...fillColumn, gap: tokens.spacingVerticalM },
  SplitPage: {
    ...fillColumn,
    gap: tokens.spacingVerticalL,
    "@media (min-width: 1024px)": { flexDirection: "row" },
  },
  Fill: fillColumn,
  FillSection: { ...fillColumn, gap: tokens.spacingVerticalM },
  Slot: { ...column, flexGrow: 1, minHeight: "320px" },
  SidePane: {
    ...column,
    gap: tokens.spacingVerticalS,
    "@media (min-width: 1024px)": { width: "288px", flexShrink: 0 },
  },
  Section: {
    ...column,
    flexShrink: 0,
    minWidth: 0,
    gap: tokens.spacingVerticalS,
  },
  Columns: {
    display: "grid",
    flexShrink: 0,
    gap: tokens.spacingHorizontalL,
    "@media (min-width: 768px)": { gridTemplateColumns: "1fr 1fr" },
  },
  Stack: { ...column, gap: tokens.spacingVerticalS },
  Hints: { ...muted, display: "grid", gap: tokens.spacingVerticalS },
  Controls: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "end",
    columnGap: tokens.spacingHorizontalL,
    rowGap: tokens.spacingVerticalS,
  },
  FieldGroup: {
    ...row,
    flexWrap: "wrap",
    columnGap: tokens.spacingHorizontalL,
    rowGap: tokens.spacingVerticalS,
    margin: 0,
    padding: 0,
    border: "none",
  },
  Legend: { ...strong, marginBottom: tokens.spacingVerticalS, padding: 0 },
  HiddenLegend: hidden,
  Field: { ...column, gap: tokens.spacingVerticalXS, alignSelf: "start" },
  InlineField: {
    ...row,
    minHeight: "32px",
    gap: tokens.spacingHorizontalS,
  },
  InlineForm: {
    display: "flex",
    alignItems: "end",
    gap: tokens.spacingHorizontalS,
  },
  Heading: { ...strong, margin: 0, fontSize: tokens.fontSizeBase300 },
  Text: { margin: 0 },
  Note: { ...muted, margin: 0 },
  Muted: muted,
  Strong: strong,
  Accent: { color: tokens.colorBrandForeground1 },
  Hidden: hidden,
  Capitalized: { textTransform: "capitalize" },
  Mono: mono,
  MutedCode: { ...mono, ...muted },
  CodeLine: {
    ...mono,
    display: "block",
    padding: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
  },
  Code: {
    ...mono,
    ...bordered,
    boxSizing: "border-box",
    flexShrink: 0,
    maxHeight: "192px",
    margin: 0,
    padding: tokens.spacingHorizontalM,
    overflow: "auto",
    backgroundColor: tokens.colorNeutralBackground3,
  },
  PlainList: { ...list, ...muted, overflowWrap: "anywhere" },
  BulletList: { ...muted, margin: 0, paddingInlineStart: "20px" },
  Log: { ...list, ...column, gap: tokens.spacingVerticalXS },
  LogEntry: {
    ...bordered,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
  },
  LogDetail: {
    ...muted,
    display: "block",
    fontSize: tokens.fontSizeBase200,
  },
  KeyList: { ...grid, gridTemplateColumns: "auto 1fr" },
  KeyRow: { display: "contents" },
  KeyName: strong,
  KeyEffect: { ...muted, margin: 0 },
  Facts: {
    ...grid,
    gridTemplateColumns: "1fr auto",
    padding: tokens.spacingHorizontalM,
  },
  FactName: muted,
  FactValue: { margin: 0, fontVariantNumeric: "tabular-nums" },
  Details: { flexShrink: 0 },
  Summary: { ...strong, cursor: "pointer" },
  CellRow: { ...row, gap: tokens.spacingHorizontalS },
  CellButtons: { display: "flex", gap: tokens.spacingHorizontalXS },
  SmallButton: { minWidth: "auto" },
  CellSelect: { ...bare, height: "100%" },
  CellInput: bare,
  Swatch: {
    ...bordered,
    boxSizing: "border-box",
    width: "16px",
    height: "16px",
  },
  Badge: {
    ...bordered,
    paddingInline: tokens.spacingHorizontalSNudge,
    backgroundColor: tokens.colorNeutralBackground3,
    fontSize: tokens.fontSizeBase200,
  },
})

function part(name: PartName) {
  const Part = ({ className, ...props }: { className?: string }) => {
    const styles = useStyles() as Partial<Record<PartName, string>>
    return createElement(elements[name] as string, {
      className: mergeClasses(styles[name], className),
      ...props,
    })
  }
  Part.displayName = name
  return Part
}

const parts = Object.fromEntries(
  (Object.keys(elements) as PartName[]).map((name) => [name, part(name)])
) as unknown as Parts

// Fluent's controls take the same value, checked and onChange props as the elements they draw.
type Control<Element extends "button" | "input" | "select"> = ComponentType<
  ComponentProps<Element>
>
const FluentButton = Button as Control<"button">
const FluentSmallButton = (props: ComponentProps<"button">) => {
  const styles = useStyles()
  const size = { size: "small" }
  return <FluentButton {...size} className={styles.SmallButton} {...props} />
}

// a basis in pixels: from "0%" the Grid would grow to the height of all its rows
const fill = { flex: "1 1 320px", minHeight: 320 }

const controls: Partial<Parts> = {
  Button: (props) => {
    const appearance = props["aria-pressed"] ? "primary" : "secondary"
    return <FluentButton {...{ appearance }} {...props} />
  },
  SmallButton: FluentSmallButton,
  Select: Select as Control<"select">,
  Input: Input as Control<"input">,
  Checkbox: Checkbox as unknown as Control<"input">,
  Radio: Radio as Control<"input">,
}

const useChartStyles = makeStyles({
  card: { flexShrink: 0, boxSizing: "border-box", width: "320px" },
  title: { display: "block" },
  chart: {
    alignSelf: "center",
    width: "208px",
    height: "208px",
    fontSize: tokens.fontSizeBase200,
    "--chart-surface": tokens.colorNeutralBackground1,
    "--chart-text": tokens.colorNeutralForeground1,
    "--chart-muted": tokens.colorNeutralForeground2,
  },
  tip: {
    ...row,
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalSNudge} ${tokens.spacingHorizontalMNudge}`,
    borderRadius: tokens.borderRadiusMedium,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorTransparentStroke}`,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    boxShadow: tokens.shadow16,
  },
  picker: { minWidth: "128px" },
})

function ChartCard({ title, description, action, children }: ChartCardProps) {
  const styles = useChartStyles()
  return (
    <Card className={styles.card}>
      <CardHeader
        header={<Subtitle2 className={styles.title}>{title}</Subtitle2>}
        description={<Caption1>{description}</Caption1>}
        action={{ children: action }}
      />
      <div className={styles.chart}>
        <ResponsiveContainer initialDimension={{ width: 208, height: 208 }}>
          {children}
        </ResponsiveContainer>
      </div>
    </Card>
  )
}

function OptionPicker({
  label,
  value,
  options,
  onValueChange,
}: OptionPickerProps) {
  return (
    <Dropdown
      size="small"
      className={useChartStyles().picker}
      aria-label={label}
      value={value}
      button={{
        children: options.find((option) => option.value === value)?.content,
      }}
      selectedOptions={[value]}
      onOptionSelect={(_, { optionValue }) =>
        optionValue && onValueChange(optionValue)
      }
    >
      {options.map((option) => (
        <Option key={option.value} value={option.value} text={option.value}>
          {option.content}
        </Option>
      ))}
    </Dropdown>
  )
}

const grids = {
  DataGrid: ({ style, ...props }: ComponentProps<typeof DataGrid>) => (
    <DataGrid style={{ ...fill, ...style }} {...props} />
  ),
  DataGridRoot: ({ style, ...props }: ComponentProps<typeof DataGridRoot>) => (
    <DataGridRoot style={{ ...fill, ...style }} {...props} />
  ),
  DataGridHeader,
  DataGridBody,
  // charts are shadcn-only
  DataGridChart: () => null,
  DataGridCsvExportMenu,
  ChartCard,
  ChartTip: (props: ComponentProps<"div">) => (
    <div className={useChartStyles().tip} {...props} />
  ),
  OptionPicker,
  useIsDark: () => useFluentTheme()[0] !== "light",
  DataWrangler: ({ style, ...props }: ComponentProps<typeof DataWrangler>) => (
    <DataWrangler style={{ flex: "1 1 0%", ...style }} {...props} />
  ),
  sparklineCell,
  useDataGrid,
  createRowSelectionColumn,
  createAsyncPickerCellEditor,
}

const ui = { ...parts, ...controls, ...grids } as unknown as ExampleUi

export function FluentExampleUi({ children }: { children: React.ReactNode }) {
  return <ExampleUiContext value={ui}>{children}</ExampleUiContext>
}
