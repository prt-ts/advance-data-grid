import { expect, test } from "vitest"

import { getHelpKeys } from "@/shared/help/help-keys"

const drawn = (keys: string, onMac: boolean) =>
  getHelpKeys(keys, onMac).map(({ text }) => text)

test("shortcuts are drawn with the keys of the user's keyboard", () => {
  expect(drawn("Mod+Shift+Z", true)).toEqual(["⌘", "⇧", "Z"])
  expect(drawn("Mod+Shift+Z", false)).toEqual(["Ctrl", "Shift", "Z"])
  expect(drawn("Alt+ArrowDown", true)).toEqual(["⌥", "↓"])
  expect(drawn("Ctrl+Space", true)).toEqual(["⌃", "Space"])
})
