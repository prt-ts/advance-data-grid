import {
  teamsHighContrastTheme,
  webDarkTheme,
  webLightTheme,
} from "@fluentui/react-components"
import { useSyncExternalStore } from "react"

export const fluentThemes = {
  light: { label: "Light", theme: webLightTheme },
  dark: { label: "Dark", theme: webDarkTheme },
  "high-contrast": { label: "High contrast", theme: teamsHighContrastTheme },
}

export type FluentThemeName = keyof typeof fluentThemes

const storageKey = "fluent-theme"
// where next-themes keeps the shadcn pages' theme, so light and dark carry over
const sharedKey = "theme"
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function read(): FluentThemeName {
  if (localStorage.getItem(storageKey) === "high-contrast") {
    return "high-contrast"
  }
  const shared = localStorage.getItem(sharedKey)
  if (shared === "light" || shared === "dark") return shared
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export function useFluentTheme() {
  const name = useSyncExternalStore(subscribe, read, () => "light" as const)
  const setTheme = (next: FluentThemeName) => {
    localStorage.setItem(storageKey, next)
    if (next !== "high-contrast") localStorage.setItem(sharedKey, next)
    for (const listener of listeners) listener()
  }
  return [name, setTheme] as const
}
