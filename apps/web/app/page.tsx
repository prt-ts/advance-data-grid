import { DataGrid } from "@prt-ts/advance-data-grid"

export default function Page() {
  return (
    <main className="flex min-h-svh flex-col gap-2 p-6">
      <h1 className="text-lg font-medium">@prt-ts/advance-data-grid</h1>
      <p className="text-muted-foreground text-sm">Playground. Examples land here as features ship.</p>
      <DataGrid />
    </main>
  )
}
