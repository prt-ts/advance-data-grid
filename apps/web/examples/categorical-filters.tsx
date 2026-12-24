"use client"

import { type DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import { useMemo } from "react"

import { DataGrid, Page } from "@/examples/ui"

interface Person {
  id: string
  name: string
  department: string
  office: string | null
  skills: string[]
  level: number
  salary: number
  startedOn: Date
}

const firstNames = ["Ana", "Ben", "Chen", "Dara", "Eli", "Femi", "Gita"]
const lastNames = ["Silva", "Okafor", "Lind", "Rao", "Moreau"]
const departments = ["Design", "Engineering", "Finance", "Sales", "Support"]
const offices = ["Berlin", "Lagos", "Lisbon", "Tokyo", null]
const skills = ["Excel", "Figma", "Python", "React", "SQL", "Writing"]

const makePeople = (count: number): Person[] =>
  Array.from({ length: count }, (_, index) => ({
    id: String(index + 1),
    name: `${firstNames[index % firstNames.length]} ${lastNames[index % lastNames.length]}`,
    department: departments[(index * 3) % departments.length]!,
    office: offices[(index * 7 + (index % 3)) % offices.length]!,
    skills: skills.filter((_, skill) => (index * (skill + 2) + skill) % 7 < 2),
    level: (index % 4) + 1,
    salary: 48_000 + ((index * 1_370) % 62_000),
    startedOn: new Date(2016 + (index % 9), index % 12, (index % 27) + 1),
  }))

const columns: DataGridColumnDef<Person>[] = [
  // No `filter`: these keep the default Condition Filter.
  { accessorKey: "name", header: "Name", size: 170 },
  // `filter: "set"` lists the values found in the data.
  {
    accessorKey: "department",
    header: "Department",
    filter: "set",
    size: 150,
  },
  { accessorKey: "office", header: "Office", filter: "set", size: 130 },
  // A list gives one option per item.
  {
    accessorKey: "skills",
    header: "Skills",
    filter: "set",
    format: (value) => (value as string[]).join(", "),
    size: 200,
  },
  {
    accessorKey: "level",
    header: "Level",
    dataType: "number",
    filter: "set",
    size: 110,
  },
  {
    accessorKey: "salary",
    header: "Salary",
    dataType: "currency",
    size: 140,
  },
  {
    accessorKey: "startedOn",
    header: "Started on",
    dataType: "date",
    size: 150,
  },
]

export function CategoricalFiltersExample() {
  const people = useMemo(() => makePeople(1_000), [])
  return (
    <Page>
      <DataGrid
        aria-label="People"
        data={people}
        columns={columns}
        getRowId={(person) => person.id}
        initialState={{
          columnFilters: [
            { id: "skills", value: { kind: "set", values: ["React", "SQL"] } },
          ],
        }}
      />
    </Page>
  )
}
