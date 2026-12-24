import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { SavingLayoutExample } from "@/examples/saving-layout"

export const metadata = exampleMetadata("saving-layout")

export default function SavingLayoutPage() {
  return (
    <ExamplePage slug="saving-layout">
      <SavingLayoutExample />
    </ExamplePage>
  )
}
