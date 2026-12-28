import { useDataGrid } from "@prt-ts/advance-data-grid/headless"
import { expect, test, vi } from "vitest"
import { render } from "vitest-browser-react"

import { GridContext, type AnyDataGrid } from "@/shared/data-grid-context"
import { useHelpDialog, type HelpDialogProps } from "@/shared/use-help-open"

const Dialog = ({ open }: HelpDialogProps) =>
  open ? <p>Help is here</p> : null

const none: never[] = []

type Load = Parameters<typeof useHelpDialog>[0]

function Help({ load }: { load: Load }) {
  const { Dialog: Loaded, props } = useHelpDialog(load)
  return Loaded ? <Loaded {...props} /> : null
}

function App({ load }: { load: Load }) {
  const grid = useDataGrid({ data: none, columns: none })
  return (
    <GridContext.Provider value={grid as unknown as AnyDataGrid}>
      <button onClick={() => grid.openHelp()}>Open</button>
      <output>{grid.getIsHelpOpen() ? "open" : "closed"}</output>
      <Help load={load} />
    </GridContext.Provider>
  )
}

test("Help that fails to load closes, keeps the page, and loads on the next try", async () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => {})
  const load = vi
    .fn<Load>()
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValue({ default: Dialog })
  const screen = await render(<App load={load} />)
  const open = screen.getByRole("button", { name: "Open" })
  await open.click()
  await expect.poll(() => logged.mock.calls.length).toBe(1)
  await expect.element(screen.getByText("closed")).toBeVisible()
  await open.click()
  await expect.element(screen.getByText("Help is here")).toBeVisible()
  expect(load).toHaveBeenCalledTimes(2)
  logged.mockRestore()
})
