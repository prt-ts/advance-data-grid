// Builds samples/spfx with the Grid packed as for npm. Fails when code of the shadcn Grid is in its bundle.
import { execFileSync } from "node:child_process"
import { readdirSync, readFileSync, renameSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { gzipSync } from "node:zlib"

const root = fileURLToPath(new URL("..", import.meta.url))
const sample = `${root}samples/spfx`
const run = (command, args, cwd = root) =>
  execFileSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  })

const grid = "@prt-ts/advance-data-grid"
run("npx", ["turbo", "build", `--filter=${grid}`, "--ui=stream"])
const [{ filename }] = JSON.parse(
  run("npm", ["pack", "--json", "-w", grid, "--pack-destination", sample])
)
renameSync(`${sample}/${filename}`, `${sample}/advance-data-grid.tgz`)
run("npm", ["install", "--no-package-lock", "--no-audit", "--no-fund"], sample)
console.log(run("npm", ["run", "build"], sample))

const dist = new URL("../samples/spfx/dist/", import.meta.url)
const bundle = readdirSync(dist)
  .filter((file) => file.endsWith(".js"))
  .map((file) => readFileSync(new URL(file, dist), "utf8"))
  .join("\n")

const unwanted = {
  "Base UI": /base-ui/i,
  "lucide-react": /lucide/i,
  Tailwind: /--tw-|tailwind|bg-background|text-muted-foreground/,
}
const found = Object.keys(unwanted).filter((name) =>
  unwanted[name].test(bundle)
)
if (!bundle.includes("data-grid-header-cell")) found.push("no Fluent Grid")

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`
console.log(
  `SPFx bundle: ${kb(Buffer.byteLength(bundle))}, ${kb(gzipSync(bundle).length)} gzipped`
)
if (found.length > 0) {
  console.error(`Unexpected in the SPFx bundle: ${found.join(", ")}`)
  process.exit(1)
}
