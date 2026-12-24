"use client"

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
} from "@prt-ts/advance-data-grid"
import { DataGridChart } from "@prt-ts/advance-data-grid/charts"
import { DataWrangler } from "@prt-ts/advance-data-grid/wrangler"
import { useTheme } from "next-themes"
import { createElement, type CSSProperties } from "react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ChartContainer } from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  elements,
  ExampleUiContext,
  type ExampleUi,
  type PartName,
  type Parts,
} from "@/examples/ui"

const classes: Partial<Record<PartName, string>> = {
  Page: "flex min-w-0 flex-1 flex-col gap-3",
  SplitPage: "flex min-w-0 flex-1 flex-col gap-4 lg:flex-row",
  Fill: "flex min-w-0 flex-1 flex-col",
  FillSection: "flex min-w-0 flex-1 flex-col gap-3",
  Slot: "flex min-h-80 flex-1 flex-col",
  SidePane: "flex w-full flex-col gap-2 text-sm lg:w-72",
  Section: "flex min-w-0 shrink-0 flex-col gap-2 text-sm",
  Columns: "grid shrink-0 gap-4 text-sm md:grid-cols-2",
  Stack: "flex flex-col gap-2",
  Block: "text-sm",
  Hints: "grid gap-2 text-sm text-muted-foreground",
  Controls: "flex flex-wrap items-end gap-x-4 gap-y-2 text-sm",
  FieldGroup: "flex flex-wrap items-center gap-x-4 gap-y-2 text-sm",
  Legend: "mb-2 font-medium",
  HiddenLegend: "sr-only",
  Field: "flex flex-col gap-1 self-start text-sm",
  InlineField: "flex min-h-8 items-center gap-2 text-sm",
  InlineForm: "flex items-end gap-2",
  Select:
    "h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground",
  Input:
    "h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground",
  Heading: "text-sm font-medium",
  Text: "text-sm",
  Note: "text-sm text-muted-foreground",
  Muted: "text-muted-foreground",
  Strong: "font-medium",
  Accent: "text-primary",
  Hidden: "sr-only",
  Capitalized: "capitalize",
  Mono: "font-mono text-xs",
  MutedCode: "font-mono text-xs text-muted-foreground",
  CodeLine: "block rounded-md bg-muted p-3 font-mono text-xs",
  Code: "max-h-48 shrink-0 overflow-auto rounded-lg border border-border bg-muted p-3 text-xs",
  PlainList: "wrap-break-word text-muted-foreground",
  BulletList: "list-disc space-y-1 ps-5 text-muted-foreground",
  Log: "flex flex-col gap-1",
  LogEntry: "rounded-md border border-border px-2 py-1",
  LogDetail: "block text-xs text-muted-foreground",
  KeyList: "grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm",
  KeyRow: "contents",
  KeyName: "font-medium",
  KeyEffect: "text-muted-foreground",
  Facts: "grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 p-3",
  FactName: "text-muted-foreground",
  FactValue: "tabular-nums",
  Details: "shrink-0 text-sm",
  Summary: "cursor-pointer font-medium",
  CellRow: "flex items-center gap-2",
  CellButtons: "flex gap-1",
  SmallButton:
    "rounded border border-border px-1.5 text-xs hover:bg-muted disabled:opacity-40",
  CellSelect: "h-full w-full bg-transparent outline-none",
  CellInput: "w-full bg-transparent outline-none",
  Swatch: "size-4 rounded-sm border border-border",
  Badge: "rounded-sm bg-muted px-1.5 text-xs",
}

const parts = Object.fromEntries(
  Object.entries(elements).map(([name, element]) => [
    name,
    (props: object) =>
      createElement(element, {
        className: classes[name as PartName],
        ...props,
      }),
  ])
) as unknown as Parts

// a basis in pixels: from "0%" the Grid would grow to the height of all its rows
const fill = "min-h-80 flex-[1_1_20rem]"

const chartColors = {
  "--chart-surface": "var(--card)",
  "--chart-text": "var(--foreground)",
  "--chart-muted": "var(--muted-foreground)",
} as CSSProperties

const ui: ExampleUi = {
  ...parts,
  Button: (props) => (
    <Button
      size="sm"
      variant={props["aria-pressed"] ? "default" : "outline"}
      {...props}
    />
  ),
  SmallButton: (props) => (
    <button type="button" className={classes.SmallButton} {...props} />
  ),
  Checkbox: (props) => <input type="checkbox" {...props} />,
  Radio: (props) => <input type="radio" {...props} />,
  DataGrid: (props) => <DataGrid className={fill} {...props} />,
  DataGridRoot: (props) => <DataGridRoot className={fill} {...props} />,
  DataGridHeader,
  DataGridBody,
  DataGridChart,
  DataGridCsvExportMenu,
  ChartCard: ({ title, description, action, children }) => (
    <Card size="sm" className="w-80 flex-none gap-2">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
        <CardAction>{action}</CardAction>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{}}
          className="mx-auto aspect-square w-full max-w-52"
          style={chartColors}
        >
          {children}
        </ChartContainer>
      </CardContent>
    </Card>
  ),
  ChartTip: (props) => (
    <div
      className="flex min-w-32 items-center gap-2 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl"
      {...props}
    />
  ),
  OptionPicker: ({ label, value, options, onValueChange }) => (
    <Select value={value} onValueChange={(next) => next && onValueChange(next)}>
      <SelectTrigger size="sm" className="w-32" aria-label={label}>
        <SelectValue>
          {(shown: string) =>
            options.find((option) => option.value === shown)?.content
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.content}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  ),
  useIsDark: () => useTheme().resolvedTheme === "dark",
  DataWrangler: (props) => <DataWrangler className="flex-1" {...props} />,
  sparklineCell,
  useDataGrid,
  createRowSelectionColumn,
  createAsyncPickerCellEditor,
}

export function ShadcnExampleUi({ children }: { children: React.ReactNode }) {
  return <ExampleUiContext value={ui}>{children}</ExampleUiContext>
}
