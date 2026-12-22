import { DataGrid } from "@prt-ts/advance-data-grid"
import { makeSampleRows, sampleFields } from "@workspace/sample-data"

import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("placeholder")

const rows = makeSampleRows(1_000)

export default function PlaceholderExample() {
  return (
    <ExamplePage slug="placeholder">
      <p className="text-sm">
        {rows.length.toLocaleString("en-US")} sample rows with{" "}
        {sampleFields.length} typed fields are ready for the first Grid.
      </p>
      <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm">
        {sampleFields.map((field) => (
          <div key={field.key} className="contents">
            <dt className="font-medium">{field.header}</dt>
            <dd className="text-muted-foreground">{field.dataType}</dd>
          </div>
        ))}
      </dl>
      <DataGrid aria-label="Sample orders" />
    </ExamplePage>
  )
}
