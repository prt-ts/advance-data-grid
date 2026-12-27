"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import { useMemo } from "react"

import { Controls, DataGrid, Note, Page } from "@/examples/ui"

interface Application {
  id: string
  name: string
  department: string
  status: string
  owner: string
  users: number
  cost: number
  renewal: Date
}

const departments = ["Finance", "Human Resources", "Operations", "Research"]
const statuses = ["Live", "Pilot", "Retiring"]
const owners = ["A. Rivera", "J. Chen", "M. Okafor", "S. Patel"]
const areas = ["Budget", "Payroll", "Hiring", "Travel", "Inventory", "Grants"]
const kinds = ["Portal", "Tracker", "Planner", "Reports", "Archive"]

function makeApplications(): Application[] {
  return Array.from({ length: 240 }, (_, i) => ({
    id: `app-${i + 1}`,
    name: `${areas[i % 6]} ${kinds[(i * 7) % 5]} ${Math.floor(i / 30) + 1}`,
    department: departments[(i * 5 + (i % 3)) % 4]!,
    status: statuses[(i * 11 + (i % 7)) % 3]!,
    owner: owners[(i * 3 + (i % 5)) % 4]!,
    users: ((i * 137) % 900) + 12,
    cost: ((i * 911) % 40_000) + 1_500,
    renewal: new Date(2027, i % 12, ((i * 5) % 27) + 1),
  }))
}

const columns: DataGridColumnDef<Application>[] = [
  { accessorKey: "name", header: "Application", size: 280 },
  { accessorKey: "department", header: "Department", size: 170 },
  { accessorKey: "status", header: "Status", size: 120 },
  { accessorKey: "owner", header: "Owner", size: 140 },
  { accessorKey: "users", header: "Users", dataType: "number", size: 120 },
  {
    accessorKey: "cost",
    header: "Yearly cost",
    dataType: "currency",
    size: 150,
  },
  { accessorKey: "renewal", header: "Renewal", dataType: "date", size: 150 },
]

export function GroupTreeExample() {
  const applications = useMemo(() => makeApplications(), [])
  return (
    <Page>
      <Controls>
        <Note>
          Open the menu of Status or Owner and choose “Make tree by this column”
          to add a level. The Application column’s menu takes levels away.
        </Note>
      </Controls>
      <DataGrid
        aria-label="Applications"
        data={applications}
        columns={columns}
        getRowId={(application) => application.id}
        groupLayout="tree"
        initialState={{
          grouping: ["department"],
          expanded: { "department:Finance": true },
        }}
      />
    </Page>
  )
}
