export interface CellAddress {
  row: number
  column: number
}

const a1Pattern = /^\$?([A-Za-z]{1,3})\$?([1-9]\d*)$/

export function parseCellAddress(text: string): CellAddress | undefined {
  const match = a1Pattern.exec(text)
  if (!match) return undefined
  const [, letters = "", digits = ""] = match
  let column = 0
  for (const letter of letters.toUpperCase()) {
    column = column * 26 + (letter.charCodeAt(0) - 64)
  }
  return { row: Number(digits) - 1, column: column - 1 }
}

export function toCellKey({ row, column }: CellAddress) {
  return `${row}:${column}`
}
