import { DataWranglerWorkbookExample } from "@/examples/data-wrangler-workbook"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("data-wrangler-workbook")

export default function DataWranglerWorkbookPage() {
  return (
    <ExamplePage slug="data-wrangler-workbook">
      <DataWranglerWorkbookExample />
    </ExamplePage>
  )
}
