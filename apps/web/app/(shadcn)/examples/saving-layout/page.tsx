import { ExamplePage, exampleMetadata } from "@/examples/example-page"
import { SavingLayoutExample } from "@/examples/saving-layout"

export const metadata = exampleMetadata("saving-layout")

export default function SavingLayoutPage() {
  return (
    <ExamplePage slug="saving-layout">
      <SavingLayoutExample />
    </ExamplePage>
  )
}
