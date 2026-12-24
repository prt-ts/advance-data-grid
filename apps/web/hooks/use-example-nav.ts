import { usePathname, useRouter } from "next/navigation"
import { useState } from "react"

import {
  examples as allExamples,
  examplesByGroup,
  type Example,
  type ExampleGroup,
} from "@/examples/registry"

function matches(example: Example, query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [example.title, example.description, example.group].some((text) =>
    text.toLowerCase().includes(needle)
  )
}

/** The state of a sidebar with the examples in groups, under `basePath`. */
export function useExampleNav(basePath: string, onNavigate: () => void) {
  // GitHub Pages adds a trailing slash
  const pathname = usePathname().replace(/(.)\/$/, "$1")
  const router = useRouter()
  const [query, setQuery] = useState("")
  const current = allExamples.find(
    ({ slug }) => pathname === `${basePath}/${slug}`
  )
  const currentGroup = current?.group
  const [openGroups, setOpenGroups] = useState<ReadonlySet<ExampleGroup>>(
    () => new Set([currentGroup ?? "Basics"])
  )
  // Going to another group opens it; the others stay as they are, so the list doesn't jump.
  const [lastGroup, setLastGroup] = useState(currentGroup)
  if (currentGroup !== lastGroup) {
    setLastGroup(currentGroup)
    if (currentGroup) toggleGroup(currentGroup, true)
  }

  const filtering = query.trim() !== ""
  const groups = examplesByGroup()
    .map(({ group, examples }) => ({
      group,
      open: filtering || openGroups.has(group),
      examples: examples.filter((example) => matches(example, query)),
    }))
    .filter(({ examples }) => examples.length > 0)

  function toggleGroup(group: ExampleGroup, open: boolean) {
    setOpenGroups((groups) => {
      const next = new Set(groups)
      if (open) next.add(group)
      else next.delete(group)
      return next
    })
  }

  function openFirstMatch() {
    const first = groups[0]?.examples[0]
    if (!filtering || !first) return false
    onNavigate()
    router.push(`${basePath}/${first.slug}`)
    return true
  }

  return {
    query,
    setQuery,
    groups,
    toggleGroup,
    openFirstMatch,
    currentSlug: current?.slug,
    currentGroup,
  }
}
