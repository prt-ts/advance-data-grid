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
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function read(): FluentThemeName {
  const saved = localStorage.getItem(storageKey)
  if (saved && saved in fluentThemes) return saved as FluentThemeName
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

export function useFluentTheme() {
  const name = useSyncExternalStore(subscribe, read, () => "light" as const)
  const setTheme = (next: FluentThemeName) => {
    localStorage.setItem(storageKey, next)
    for (const listener of listeners) listener()
  }
  return [name, setTheme] as const
}
