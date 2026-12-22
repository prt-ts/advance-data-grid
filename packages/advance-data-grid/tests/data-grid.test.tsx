import { DataGrid } from "@prt-ts/advance-data-grid"
import { expect, test } from "vitest"
import { render } from "vitest-browser-react"

test("the ready-made grid renders as a grid", async () => {
  const screen = await render(<DataGrid aria-label="Orders" />)

  await expect
    .element(screen.getByRole("grid", { name: "Orders" }))
    .toBeInTheDocument()
})
