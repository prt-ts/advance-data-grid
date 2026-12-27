import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { GroupTreeExample } from "@/examples/group-tree"

export const metadata = exampleMetadata("group-tree")

export default function GroupTreePage() {
  return (
    <ExamplePage slug="group-tree">
      <GroupTreeExample />
    </ExamplePage>
  )
}
