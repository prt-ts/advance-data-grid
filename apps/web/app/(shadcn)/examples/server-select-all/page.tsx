import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { ServerSelectAllExample } from "@/examples/server-select-all"

export const metadata = exampleMetadata("server-select-all")

export default function ServerSelectAllPage() {
  return (
    <ExamplePage slug="server-select-all">
      <ServerSelectAllExample />
    </ExamplePage>
  )
}
