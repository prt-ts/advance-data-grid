import type { MultiSortModifier } from "@prt-ts/advance-data-grid/headless"

export const sortModifiers: { value: MultiSortModifier; label: string }[] = [
  { value: "either", label: "Shift or Ctrl/Cmd" },
  { value: "shift", label: "Shift" },
  { value: "ctrl", label: "Ctrl/Cmd" },
  { value: "none", label: "None (single column)" },
]
