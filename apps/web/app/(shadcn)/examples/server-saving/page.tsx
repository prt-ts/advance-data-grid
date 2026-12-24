import { ServerSavingExample } from "@/examples/server-saving"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("server-saving")

export default function ServerSavingPage() {
  return (
    <ExamplePage slug="server-saving">
      <ServerSavingExample />
    </ExamplePage>
  )
}
