import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { ExcelExportExample } from "@/examples/excel-export"

export const metadata = exampleMetadata("excel-export")

export default function ExcelExportPage() {
  return (
    <ExamplePage slug="excel-export">
      <ExcelExportExample />
    </ExamplePage>
  )
}
