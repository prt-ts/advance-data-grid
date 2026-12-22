import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { CsvExportExample } from "@/examples/csv-export"

export const metadata = exampleMetadata("csv-export")

export default function CsvExportPage() {
  return (
    <ExamplePage slug="csv-export">
      <CsvExportExample />
    </ExamplePage>
  )
}
