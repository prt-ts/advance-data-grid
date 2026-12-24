import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { ExcelExportExample } from "@/examples/excel-export"

export const metadata = exampleMetadata("excel-export")

export default function ExcelExportPage() {
  return (
    <ExamplePage slug="excel-export">
      <ExcelExportExample />
    </ExamplePage>
  )
}
