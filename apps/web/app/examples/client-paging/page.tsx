import { ClientPagingExample } from "@/examples/client-paging"
import { ExamplePage, exampleMetadata } from "@/examples/example-page"

export const metadata = exampleMetadata("client-paging")

export default function ClientPagingPage() {
  return (
    <ExamplePage slug="client-paging">
      <ClientPagingExample />
    </ExamplePage>
  )
}
