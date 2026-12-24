import { ColumnGroupsExample } from "@/examples/column-groups"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("column-groups")

export default function ColumnGroupsPage() {
  return (
    <ExamplePage slug="column-groups">
      <ColumnGroupsExample />
    </ExamplePage>
  )
}
