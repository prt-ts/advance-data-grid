const customers = [
  { name: "Ana Costa", email: "ana@example.com", city: "Lisbon", vip: true },
  { name: "Bram Visser", email: "bram@example.com", city: "Utrecht" },
  { name: "Chidi Okafor", email: "chidi@example.com", city: "Lagos" },
  { name: "Dara Lund", email: "dara@example.com", city: "Oslo", vip: true },
]
const products = [
  { sku: "DSK-1", name: "Desk", price: 320 },
  { sku: "LMP-4", name: "Lamp", price: 45 },
  { sku: "CHR-2", name: "Chair", price: 130 },
  { sku: "MON-7", name: "Monitor", price: 210 },
]
const statuses = ["paid", "shipped", "delayed", "returned"]

/** Orders as an API returns them, with objects and lists inside. */
export function makeOrders(count: number) {
  return Array.from({ length: count }, (_, index) => {
    const customer = customers[index % customers.length]!
    const lines = Array.from({ length: 1 + (index % 3) }, (_, line) => ({
      ...products[(index + line) % products.length]!,
      quantity: 1 + ((index + line) % 5),
      options: line % 2 ? ["gift wrap", "engraving"] : [],
    }))
    const status = statuses[(index * 7) % statuses.length]!
    return {
      order: 5_000 + index,
      status,
      total: lines.reduce((sum, item) => sum + item.price * item.quantity, 0),
      customer: {
        name: customer.name,
        email: customer.email,
        vip: customer.vip ?? false,
        address: {
          city: customer.city,
          country: ["PT", "NL", "NG", "NO"][index % 4],
        },
      },
      lines,
      shipment:
        status === "paid"
          ? null
          : {
              carrier: index % 2 ? "Post" : "Courier",
              events: [
                {
                  at: `2024-05-${String(1 + (index % 28)).padStart(2, "0")}`,
                  note: "Picked up",
                },
                {
                  at: `2024-06-${String(1 + (index % 28)).padStart(2, "0")}`,
                  note: "Delivered",
                },
              ],
            },
      tags: index % 5 ? ["web"] : ["web", "priority"],
    }
  })
}
