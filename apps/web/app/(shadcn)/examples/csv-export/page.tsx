import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { CsvExportExample } from "@/examples/csv-export"

export const metadata = exampleMetadata("csv-export")

export default function CsvExportPage() {
  return (
    <ExamplePage slug="csv-export">
      <CsvExportExample />
    </ExamplePage>
  )
}
