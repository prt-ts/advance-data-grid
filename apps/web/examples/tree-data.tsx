"use client"

import { DataGrid, type DataGridColumnDef } from "@prt-ts/advance-data-grid"
import type { ColumnFiltersState } from "@tanstack/react-table"
import { useId, useMemo, useState } from "react"

interface FileNode {
  id: string
  name: string
  kind: "Folder" | "File"
  size: number
  modified: Date
  children?: FileNode[]
}

interface Employee {
  path: string[]
  title: string
  salary: number
}

function makeFolder(id: string, name: string, depth: number): FileNode {
  const seed = id.split("/").reduce((sum, part) => sum + part.length, depth)
  const files: FileNode[] = Array.from({ length: 3 + (seed % 4) }, (_, i) => ({
    id: `${id}/f${i}`,
    name: `${name.toLowerCase().replace(/\s+/g, "-")}-${i + 1}.${["txt", "md", "csv", "png"][(seed + i) % 4]}`,
    kind: "File",
    size: ((seed * 37 + i * 101) % 900) + 4,
    modified: new Date(2026, (seed + i) % 12, ((seed * 3 + i) % 27) + 1),
  }))
  const folders: FileNode[] =
    depth < 3
      ? ["Projects", "Reports", "Archive"]
          .slice(0, 3 - depth)
          .map((child, i) => makeFolder(`${id}/d${i}`, child, depth + 1))
      : []
  const children = [...folders, ...files]
  return {
    id,
    name,
    kind: "Folder",
    size: children.reduce((sum, child) => sum + child.size, 0),
    modified: new Date(
      Math.max(...children.map((child) => child.modified.getTime()))
    ),
    children,
  }
}

const includesName = (
  row: { getValue: (id: string) => unknown },
  columnId: string,
  value: string
) => String(row.getValue(columnId)).toLowerCase().includes(value.toLowerCase())

const fileColumns: DataGridColumnDef<FileNode>[] = [
  { accessorKey: "name", header: "Name", size: 320, filterFn: includesName },
  { accessorKey: "kind", header: "Kind", size: 110 },
  {
    accessorKey: "size",
    header: "Size (KB)",
    dataType: "number",
    size: 130,
  },
  { accessorKey: "modified", header: "Modified", dataType: "date", size: 150 },
]

const staff: Employee[] = [
  { path: ["Ada Lovelace"], title: "Chief Executive", salary: 320000 },
  { path: ["Ada Lovelace", "Grace Hopper"], title: "CTO", salary: 260000 },
  {
    path: ["Ada Lovelace", "Grace Hopper", "Linus Torvalds"],
    title: "Platform Lead",
    salary: 190000,
  },
  {
    path: ["Ada Lovelace", "Grace Hopper", "Linus Torvalds", "Ken Thompson"],
    title: "Engineer",
    salary: 150000,
  },
  {
    path: ["Ada Lovelace", "Grace Hopper", "Margaret Hamilton"],
    title: "Quality Lead",
    salary: 185000,
  },
  { path: ["Ada Lovelace", "Alan Turing"], title: "CFO", salary: 250000 },
  {
    path: ["Ada Lovelace", "Alan Turing", "Katherine Johnson"],
    title: "Analyst",
    salary: 140000,
  },
]

const staffColumns: DataGridColumnDef<Employee>[] = [
  {
    id: "name",
    accessorFn: (employee) => employee.path.at(-1),
    header: "Name",
    size: 280,
  },
  { accessorKey: "title", header: "Title", size: 180 },
  {
    accessorKey: "salary",
    header: "Salary",
    dataType: "currency",
    size: 150,
  },
]

export function TreeDataExample() {
  const filterId = useId()
  const files = useMemo(
    () => [makeFolder("home", "Home", 0), makeFolder("shared", "Shared", 1)],
    []
  )
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const search = String(columnFilters[0]?.value ?? "")

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-8">
      <section className="flex min-h-0 flex-1 flex-col gap-3">
        <h2 className="font-medium">From sub-rows</h2>
        <div className="flex items-center gap-2">
          <label htmlFor={filterId} className="text-sm">
            Filter by name
          </label>
          <input
            id={filterId}
            value={search}
            onChange={(event) =>
              setColumnFilters(
                event.target.value
                  ? [{ id: "name", value: event.target.value }]
                  : []
              )
            }
            placeholder="e.g. report"
            className="h-8 rounded-md border border-border bg-background px-2 text-sm"
          />
          <span className="text-sm text-muted-foreground">
            Matching rows keep their folders.
          </span>
        </div>
        <DataGrid
          aria-label="Files"
          data={files}
          columns={fileColumns}
          getRowId={(file) => file.id}
          getSubRows={(file) => file.children}
          initialState={{ expanded: { home: true } }}
          state={{ columnFilters }}
          onColumnFiltersChange={setColumnFilters}
          className="min-h-80 flex-1"
        />
      </section>
      <section className="flex min-h-0 flex-1 flex-col gap-3">
        <h2 className="font-medium">From a parent path</h2>
        <DataGrid
          aria-label="Staff"
          data={staff}
          columns={staffColumns}
          getRowId={(employee) => employee.path.join("/")}
          getDataPath={(employee) => employee.path}
          initialState={{ expanded: true }}
          className="min-h-64 flex-1"
        />
      </section>
    </div>
  )
}
