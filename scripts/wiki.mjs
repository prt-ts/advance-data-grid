// node scripts/wiki.mjs <folder>   writes docs/ as GitHub wiki pages
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const docs = path.join(root, "docs")
const repo = "https://github.com/prt-ts/advance-data-grid"
const out = process.argv[2]
if (!out) throw new Error("usage: node scripts/wiki.mjs <folder>")

const files = fs
  .readdirSync(docs, { recursive: true })
  .filter((file) => file.endsWith(".md") && !/^(adr|agents)\//.test(file))
  .map((file) => path.join(docs, file))

// wiki pages have no folders: each is named after its heading
const pages = new Map()
for (const file of files) {
  const heading = /^# (.+)$/m.exec(fs.readFileSync(file, "utf8"))[1]
  const name = file === path.join(docs, "README.md") ? "Home" : heading
  const page = name.replace(/[^\w -]/g, "").replace(/ /g, "-")
  if ([...pages.values()].some((other) => other.page === page)) {
    throw new Error(`two pages are named ${page}`)
  }
  pages.set(file, { page, name })
}

function wikiLink(from, link) {
  if (/^(#|[a-z]+:)/.test(link)) return link
  const [target, anchor] = link.split("#")
  const file = path.resolve(path.dirname(from), target)
  const hash = anchor ? `#${anchor}` : ""
  if (pages.has(file)) return `${pages.get(file).page}${hash}`
  const kind = fs.statSync(file).isDirectory() ? "tree" : "blob"
  return `${repo}/${kind}/main/${path.relative(root, file)}${hash}`
}

fs.mkdirSync(out, { recursive: true })
for (const old of fs.readdirSync(out)) {
  if (old.endsWith(".md")) fs.rmSync(path.join(out, old))
}
for (const [file, { page }] of pages) {
  const text = fs
    .readFileSync(file, "utf8")
    .replace(/^# .+\n+/, "")
    .split(/(^```[\s\S]*?^```)/m)
    .map((part) =>
      part.startsWith("```")
        ? part
        : part.replace(
            /\]\(([^)\s]+)\)/g,
            (_, link) => `](${wikiLink(file, link)})`
          )
    )
    .join("")
  fs.writeFileSync(path.join(out, `${page}.md`), text)
}

const list = (folder) =>
  [...pages]
    .filter(([file]) => path.relative(docs, path.dirname(file)) === folder)
    .map(([, { page, name }]) => `- [${name}](${page})`)
    .sort((a, b) => a.localeCompare(b, "en"))
    .join("\n")
fs.writeFileSync(
  path.join(out, "_Sidebar.md"),
  `- [Home](Home)\n- [Quick start](Quick-start)\n- [Concepts](Concepts)\n\n**Guides**\n\n${list("guides")}\n\n**Reference**\n\n${list("reference")}\n`
)
fs.writeFileSync(
  path.join(out, "_Footer.md"),
  `This wiki is copied from [docs](${repo}/tree/main/docs). Edit the files there: changes made here are overwritten.\n`
)
console.log(`wiki: ${pages.size} pages`)
