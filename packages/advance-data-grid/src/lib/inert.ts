import { version } from "react"

/** The value that makes React write `inert`: React 18 drops `true`, React 19 drops `""`. */
export const inert = (parseInt(version) < 19 ? "" : true) as true
