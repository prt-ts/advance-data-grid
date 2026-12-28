export interface HelpKey {
  /** What is drawn on the key. */
  text: string
  /** What a screen reader says, when that isn't the text. */
  name?: string
}

/** Whether to show Mac keys. Help opens in the browser only. */
export const isMac = () =>
  /mac|iphone|ipad/i.test(globalThis.navigator?.platform ?? "")

const same: Record<string, HelpKey> = {
  ArrowUp: { text: "↑", name: "Up arrow" },
  ArrowDown: { text: "↓", name: "Down arrow" },
  ArrowLeft: { text: "←", name: "Left arrow" },
  ArrowRight: { text: "→", name: "Right arrow" },
  Arrows: { text: "Arrow keys" },
  PageUp: { text: "Page Up" },
  PageDown: { text: "Page Down" },
  Escape: { text: "Esc", name: "Escape" },
}

const mac: Record<string, HelpKey> = {
  Mod: { text: "⌘", name: "Command" },
  Ctrl: { text: "⌃", name: "Control" },
  Alt: { text: "⌥", name: "Option" },
  Shift: { text: "⇧", name: "Shift" },
}

const other: Record<string, HelpKey> = {
  Mod: { text: "Ctrl", name: "Control" },
  Ctrl: { text: "Ctrl", name: "Control" },
}

/** `Mod+Shift+Z` as the keys to draw. */
export function getHelpKeys(keys: string, onMac = isMac()): HelpKey[] {
  const names = onMac ? mac : other
  return keys.split("+").map((key) => names[key] ?? same[key] ?? { text: key })
}
