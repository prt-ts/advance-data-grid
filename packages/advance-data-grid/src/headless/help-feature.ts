import {
  assignTableAPIs,
  makeStateUpdater,
  type OnChangeFn,
  type RowData,
  type TableFeature,
  type TableFeatures,
  type Updater,
} from "@tanstack/react-table"
import type { ReactNode } from "react"

/** One line of a shortcut table. */
export interface DataGridHelpShortcut {
  /** Keys joined with `+`; more than one entry means any of them. `Mod` is Cmd on a Mac and Ctrl elsewhere. */
  keys: string[]
  label: string
}

export interface DataGridHelpSection {
  id: string
  title: string
  /** Short tips, shown as a list. */
  tips?: string[]
  shortcuts?: DataGridHelpShortcut[]
  /** Anything else, shown under the tips and shortcuts. Search looks at the title only. */
  content?: ReactNode
}

/** A category in the Help popup. */
export interface DataGridHelpTopic {
  id: string
  title: string
  sections: DataGridHelpSection[]
}

export interface TableState_Help {
  helpOpen: boolean
}

export interface TableOptions_Help {
  /** Takes Help away: its button in the side panel, and Ctrl/Cmd+/. The Grid's other shortcuts keep working. Default false. */
  disableHelp?: boolean
  /** Add, replace, translate or remove Help topics: receives the built-in ones for what this Grid can do and returns the ones to show. */
  helpTopics?: (topics: DataGridHelpTopic[]) => DataGridHelpTopic[]
  onHelpOpenChange?: OnChangeFn<boolean>
}

export interface Table_Help {
  setHelpOpen: (updater: Updater<boolean>) => void
  /** Whether Help is offered. */
  getCanOpenHelp: () => boolean
  /** Whether Help is open, in its popup or in the side panel. */
  getIsHelpOpen: () => boolean
  openHelp: () => void
  closeHelp: () => void
}

/* eslint-disable @typescript-eslint/no-unused-vars -- merged interfaces repeat TanStack's type parameters */
declare module "@tanstack/table-core" {
  interface Plugins {
    helpFeature: TableFeature
  }
  interface TableState_FeatureMap {
    helpFeature: TableState_Help
  }
  interface TableOptions_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    helpFeature: TableOptions_Help
  }
  interface Table_FeatureMap<
    TFeatures extends TableFeatures,
    TData extends RowData,
  > {
    helpFeature: Table_Help
  }
}
/* eslint-enable @typescript-eslint/no-unused-vars */

interface HelpTable extends Table_Help {
  options: TableOptions_Help
  atoms: { helpOpen?: { get: () => boolean } }
}

export const helpFeature: TableFeature = {
  getInitialState: (initialState) => ({ helpOpen: false, ...initialState }),
  getDefaultTableOptions: (table) => ({
    onHelpOpenChange: makeStateUpdater("helpOpen", table),
  }),
  constructTableAPIs: (anyTable) => {
    const table = anyTable as unknown as HelpTable
    assignTableAPIs("helpFeature", anyTable, {
      table_setHelpOpen: {
        fn: (updater: Updater<boolean>) =>
          table.options.onHelpOpenChange?.(updater),
      },
      table_getCanOpenHelp: { fn: () => table.options.disableHelp !== true },
      table_getIsHelpOpen: {
        fn: () => table.getCanOpenHelp() && !!table.atoms.helpOpen?.get(),
      },
      table_openHelp: {
        fn: () => {
          if (table.getCanOpenHelp()) table.setHelpOpen(true)
        },
      },
      table_closeHelp: { fn: () => table.setHelpOpen(false) },
    })
  },
}
