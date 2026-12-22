import { ColumnGroupsExample } from "@/examples/column-groups"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("column-groups")

export default function ColumnGroupsPage() {
  return (
    <ExamplePage slug="column-groups">
      <ColumnGroupsExample />
    </ExamplePage>
  )
}
