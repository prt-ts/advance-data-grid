"use client"

import { useId, useState } from "react"

import type {
  DataGridHelpSection,
  DataGridHelpTopic,
} from "@/headless/help-feature"
import type { AnyDataGrid } from "@/shared/data-grid-context"
import type { HelpReading } from "@/shared/help/help-dock"
import { getHelpKeys } from "@/shared/help/help-keys"
import { getBuiltInHelpTopics } from "@/shared/help/help-topics"

const includes = (text: string, query: string) =>
  text.toLocaleLowerCase().includes(query)

const keyText = (keys: string) =>
  getHelpKeys(keys)
    .map(({ text, name }) => `${text} ${name ?? ""}`)
    .join(" ")

// A section whose title matches is shown whole, else only its matching lines.
function searchSection(
  section: DataGridHelpSection,
  query: string
): DataGridHelpSection | undefined {
  if (includes(section.title, query)) return section
  const tips = section.tips?.filter((tip) => includes(tip, query))
  const shortcuts = section.shortcuts?.filter(
    ({ label, keys }) =>
      includes(label, query) ||
      keys.some((key) => includes(keyText(key), query))
  )
  if (!tips?.length && !shortcuts?.length) return undefined
  return { ...section, tips, shortcuts, content: undefined }
}

// A topic whose title matches is shown whole.
const searchTopics = (topics: DataGridHelpTopic[], query: string) =>
  topics.flatMap((topic) => {
    if (includes(topic.title, query)) return [topic]
    const sections = topic.sections.flatMap(
      (section) => searchSection(section, query) ?? []
    )
    return sections.length ? [{ ...topic, sections }] : []
  })

/** Help's topics, the chosen one, and search over all of them. */
export function useHelp(grid: AnyDataGrid, start?: HelpReading) {
  const id = useId()
  // as the Grid was when Help opened
  const [topics] = useState(() => {
    const builtIn = getBuiltInHelpTopics(grid)
    return grid.options.helpTopics?.(builtIn) ?? builtIn
  })
  const [chosen, setChosen] = useState(start?.topic ?? topics[0]?.id)
  const [query, setQuery] = useState(start?.query ?? "")
  const needle = query.trim().toLocaleLowerCase()
  const found = needle ? searchTopics(topics, needle) : topics
  const active = topics.find((topic) => topic.id === chosen) ?? topics[0]
  return {
    text: grid.getText(),
    dir: grid.getDirection(),
    query,
    setQuery,
    /** To go on from here where Help moves to. */
    reading: { topic: active?.id, query } satisfies HelpReading,
    panelId: `${id}-panel`,
    /** The topics to choose from. */
    topics: found.map(({ id: topicId, title }) => ({
      id: topicId,
      title,
      current: !needle && topicId === active?.id,
      choose: () => {
        setQuery("")
        setChosen(topicId)
      },
    })),
    /** What to read: the chosen topic, or everything that matches the search. */
    shown: needle ? found : active ? [active] : [],
  }
}
