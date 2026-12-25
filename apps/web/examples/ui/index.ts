"use client"

import type * as Shadcn from "@prt-ts/advance-data-grid"
import type { DataGridChart as ShadcnChart } from "@prt-ts/advance-data-grid/charts"
import type { RowData } from "@tanstack/react-table"
import type { ResponsiveContainer } from "recharts"
import type { DataWrangler as ShadcnWrangler } from "@prt-ts/advance-data-grid/wrangler"
import {
  createContext,
  createElement,
  useContext,
  useMemo,
  type ComponentProps,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react"

/** The parts examples are made of, and the element each one is. */
export const elements = {
  Page: "div",
  SplitPage: "div",
  Fill: "div",
  FillSection: "section",
  Slot: "div",
  SidePane: "section",
  Section: "section",
  Columns: "div",
  Stack: "div",
  Block: "div",
  Hints: "div",
  Controls: "div",
  FieldGroup: "fieldset",
  Legend: "legend",
  HiddenLegend: "legend",
  Field: "label",
  InlineField: "label",
  InlineForm: "form",
  Button: "button",
  Select: "select",
  Input: "input",
  Checkbox: "input",
  Radio: "input",
  Heading: "h2",
  Text: "p",
  Note: "p",
  Muted: "span",
  Strong: "span",
  Accent: "span",
  Hidden: "span",
  Capitalized: "span",
  Mono: "span",
  MutedCode: "output",
  CodeLine: "output",
  Code: "pre",
  PlainList: "ul",
  BulletList: "ul",
  Log: "ol",
  LogEntry: "li",
  LogDetail: "span",
  KeyList: "dl",
  KeyRow: "div",
  KeyName: "dt",
  KeyEffect: "dd",
  Facts: "dl",
  FactName: "dt",
  FactValue: "dd",
  Details: "details",
  Summary: "summary",
  CellRow: "span",
  CellButtons: "div",
  SmallButton: "button",
  CellSelect: "select",
  CellInput: "input",
  Swatch: "span",
  Badge: "span",
} as const

export type PartName = keyof typeof elements

export type Parts = {
  [Name in PartName]: ComponentType<ComponentProps<(typeof elements)[Name]>>
}

export interface ChartCardProps {
  title: string
  description: string
  action: ReactNode
  /** A recharts chart; it can use the colors `--chart-surface`, `--chart-text` and `--chart-muted`. */
  children: ComponentProps<typeof ResponsiveContainer>["children"]
}

export interface OptionPickerProps {
  label: string
  value: string
  options: { value: string; content: ReactNode }[]
  onValueChange: (value: string) => void
}

/** What draws an example: the Grid and the parts around it, in one UI library. */
export interface ExampleUi extends Parts {
  DataGrid: typeof Shadcn.DataGrid
  DataGridRoot: typeof Shadcn.DataGridRoot
  DataGridHeader: typeof Shadcn.DataGridHeader
  DataGridBody: typeof Shadcn.DataGridBody
  DataGridChart: typeof ShadcnChart
  DataWrangler: typeof ShadcnWrangler
  DataGridCsvExportMenu: typeof Shadcn.DataGridCsvExportMenu
  ChartCard: ComponentType<ChartCardProps>
  ChartTip: ComponentType<{ children: ReactNode }>
  OptionPicker: ComponentType<OptionPickerProps>
  useIsDark: () => boolean
  sparklineCell: typeof Shadcn.sparklineCell
  useDataGrid: typeof Shadcn.useDataGrid
  createRowSelectionColumn: typeof Shadcn.createRowSelectionColumn
  createAsyncPickerCellEditor: typeof Shadcn.createAsyncPickerCellEditor
}

export const ExampleUiContext = createContext<ExampleUi | null>(null)

function useUi() {
  const ui = useContext(ExampleUiContext)
  if (!ui) throw new Error("Examples need an ExampleUiContext around them")
  return ui
}

// Examples import these, so the same code runs on the shadcn and the Fluent Grid.
function part<
  Name extends keyof Omit<
    ExampleUi,
    | "createAsyncPickerCellEditor"
    | "createRowSelectionColumn"
    | "sparklineCell"
    | "useDataGrid"
    | "useIsDark"
  >,
>(name: Name) {
  const Part = (props: object) =>
    createElement(useUi()[name] as ComponentType<object>, props)
  Part.displayName = name
  return Part as unknown as ExampleUi[Name]
}

export const useDataGrid: ExampleUi["useDataGrid"] = (options, selector) => {
  const { useDataGrid: useUiDataGrid } = useUi()
  return useUiDataGrid(options, selector)
}

export const useIsDark = () => useUi().useIsDark()

export function useRowSelectionColumn<TData extends RowData>() {
  const { createRowSelectionColumn } = useUi()
  return useMemo(
    () => createRowSelectionColumn<TData>(),
    [createRowSelectionColumn]
  )
}

type SparklineCell = ReturnType<ExampleUi["sparklineCell"]>

function UiSparklineCell({
  options,
  context,
}: {
  options: Parameters<ExampleUi["sparklineCell"]>[0]
  context: Parameters<SparklineCell>[0]
}) {
  return useUi().sparklineCell(options)(context)
}

export const sparklineCell = ((options) => (context: never) =>
  createElement(UiSparklineCell, {
    options,
    context,
  })) as ExampleUi["sparklineCell"]

type CreatePicker = ExampleUi["createAsyncPickerCellEditor"]

/** Columns are made outside React, so the picker finds its UI when it opens. */
export const createAsyncPickerCellEditor: CreatePicker = (options) => {
  const editors = new Map<CreatePicker, ComponentType<object>>()
  function Picker(props: object) {
    const { createAsyncPickerCellEditor: create } = useUi()
    if (!editors.has(create)) {
      editors.set(create, create(options).component as ComponentType<object>)
    }
    return createElement(editors.get(create)!, props)
  }
  // each UI draws its own arrow
  const Icon = () =>
    useUi().createAsyncPickerCellEditor(options).icon as ReactElement
  return {
    component: Picker,
    icon: createElement(Icon),
    placement: "popup",
  }
}

export const DataGrid = part("DataGrid")
export const DataGridRoot = part("DataGridRoot")
export const DataGridHeader = part("DataGridHeader")
export const DataGridBody = part("DataGridBody")
export const DataGridChart = part("DataGridChart")
export const DataWrangler = part("DataWrangler")
export const DataGridCsvExportMenu = part("DataGridCsvExportMenu")
export const ChartCard = part("ChartCard")
export const ChartTip = part("ChartTip")
export const OptionPicker = part("OptionPicker")
export const Page = part("Page")
export const SplitPage = part("SplitPage")
export const Fill = part("Fill")
export const FillSection = part("FillSection")
export const Slot = part("Slot")
export const SidePane = part("SidePane")
export const Section = part("Section")
export const Columns = part("Columns")
export const Stack = part("Stack")
export const Block = part("Block")
export const Hints = part("Hints")
export const Controls = part("Controls")
export const FieldGroup = part("FieldGroup")
export const Legend = part("Legend")
export const HiddenLegend = part("HiddenLegend")
export const Field = part("Field")
export const InlineField = part("InlineField")
export const InlineForm = part("InlineForm")
export const Button = part("Button")
export const Select = part("Select")
export const Input = part("Input")
export const Checkbox = part("Checkbox")
export const Radio = part("Radio")
export const Heading = part("Heading")
export const Text = part("Text")
export const Note = part("Note")
export const Muted = part("Muted")
export const Strong = part("Strong")
export const Accent = part("Accent")
export const Hidden = part("Hidden")
export const Capitalized = part("Capitalized")
export const Mono = part("Mono")
export const MutedCode = part("MutedCode")
export const CodeLine = part("CodeLine")
export const Code = part("Code")
export const PlainList = part("PlainList")
export const BulletList = part("BulletList")
export const Log = part("Log")
export const LogEntry = part("LogEntry")
export const LogDetail = part("LogDetail")
export const KeyList = part("KeyList")
export const KeyRow = part("KeyRow")
export const KeyName = part("KeyName")
export const KeyEffect = part("KeyEffect")
export const Facts = part("Facts")
export const FactName = part("FactName")
export const FactValue = part("FactValue")
export const Details = part("Details")
export const Summary = part("Summary")
export const CellRow = part("CellRow")
export const CellButtons = part("CellButtons")
export const SmallButton = part("SmallButton")
export const CellSelect = part("CellSelect")
export const CellInput = part("CellInput")
export const Swatch = part("Swatch")
export const Badge = part("Badge")
