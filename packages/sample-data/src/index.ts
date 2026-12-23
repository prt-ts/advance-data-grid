export type SampleDataType =
  | "text"
  | "number"
  | "currency"
  | "percent"
  | "date"
  | "datetime"
  | "boolean"
  | "select"

export const sampleStatuses = [
  "Pending",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const
export type SampleStatus = (typeof sampleStatuses)[number]

export interface SampleRow {
  id: string
  product: string
  quantity: number
  price: number
  discount: number
  orderedOn: Date
  updatedAt: Date
  inStock: boolean
  status: SampleStatus
}

export interface SampleField {
  key: Exclude<keyof SampleRow, "id">
  header: string
  dataType: SampleDataType
}

export const sampleFields: readonly SampleField[] = [
  { key: "product", header: "Product", dataType: "text" },
  { key: "quantity", header: "Quantity", dataType: "number" },
  { key: "price", header: "Price", dataType: "currency" },
  { key: "discount", header: "Discount", dataType: "percent" },
  { key: "orderedOn", header: "Ordered on", dataType: "date" },
  { key: "updatedAt", header: "Updated at", dataType: "datetime" },
  { key: "inStock", header: "In stock", dataType: "boolean" },
  { key: "status", header: "Status", dataType: "select" },
]

const adjectives = [
  "Red",
  "Quiet",
  "Swift",
  "Bright",
  "Heavy",
  "Tiny",
  "Smart",
  "Bold",
]
const nouns = [
  "Lamp",
  "Chair",
  "Kettle",
  "Desk",
  "Monitor",
  "Backpack",
  "Clock",
  "Speaker",
]
const dayMs = 86_400_000
const firstDay = Date.UTC(2024, 0, 1)

function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

export function makeSampleRows(
  count: number,
  options: { seed?: number } = {}
): SampleRow[] {
  const random = mulberry32(options.seed ?? 1)
  const int = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1))
  const pick = <T>(items: readonly T[]) => items[int(0, items.length - 1)] as T

  return Array.from({ length: count }, (_, index) => {
    const ordered = new Date(firstDay + int(0, 730) * dayMs)
    return {
      id: `row-${index + 1}`,
      product: `${pick(adjectives)} ${pick(nouns)}`,
      quantity: int(0, 500),
      price: int(100, 99_999) / 100,
      discount: int(0, 50) / 100,
      orderedOn: new Date(
        ordered.getUTCFullYear(),
        ordered.getUTCMonth(),
        ordered.getUTCDate()
      ),
      updatedAt: new Date(ordered.getTime() + int(0, 30 * 24 * 60) * 60_000),
      inStock: random() < 0.7,
      status: pick(sampleStatuses),
    }
  })
}
