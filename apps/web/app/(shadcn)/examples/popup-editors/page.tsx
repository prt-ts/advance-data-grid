import { ExamplePage } from "@/examples/example-page"
import { exampleMetadata } from "@/examples/find-example"
import { PopupEditorsExample } from "@/examples/popup-editors"

export const metadata = exampleMetadata("popup-editors")

export default function PopupEditorsPage() {
  return (
    <ExamplePage slug="popup-editors">
      <PopupEditorsExample />
    </ExamplePage>
  )
}
