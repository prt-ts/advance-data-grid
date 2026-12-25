import { HeaderTemplatesExample } from "@/examples/header-templates"
import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"

export const metadata = exampleMetadata("header-templates")

export default function HeaderTemplatesPage() {
  return (
    <ExamplePage slug="header-templates">
      <HeaderTemplatesExample />
    </ExamplePage>
  )
}
