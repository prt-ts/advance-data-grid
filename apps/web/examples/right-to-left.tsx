"use client"

import {
  DataGrid,
  type DataGridColumnDef,
  type DataGridText,
} from "@prt-ts/advance-data-grid"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

const arabicHeaders: Record<string, string> = {
  id: "الطلب",
  product: "المنتج",
  quantity: "الكمية",
  price: "السعر",
  discount: "الخصم",
  orderedOn: "تاريخ الطلب",
  updatedAt: "آخر تحديث",
  inStock: "متوفر",
  status: "الحالة",
}

const arabicText: Partial<DataGridText> = {
  booleanTrue: "نعم",
  booleanFalse: "لا",
  sortOrder: ({ index, count }) => `ترتيب الفرز ${index} من ${count}`,
  sparklineSummary: ({ count, first, last, low, high }) =>
    `اتجاه من ${count} قيم من ${first} إلى ${last}، الأدنى ${low}، الأعلى ${high}`,
  sparklineEmpty: "لا توجد قيم",
  sortAscending: ({ column }) => `${column} تصاعديًا`,
  sortDescending: ({ column }) => `${column} تنازليًا`,
  sortedBy: ({ columns }) => `مرتّب حسب ${columns.join("، ثم ")}`,
  sortRemoved: "أُزيل الفرز",
  selectRow: "تحديد الصف",
  selectAllRows: "تحديد كل الصفوف",
  selectAllMatchingRows: "تحديد كل الصفوف المطابقة",
  loadingRows: "جارٍ تحميل الصفوف",
  noRows: "لا توجد صفوف",
  noMatchingRows: "لا توجد صفوف مطابقة للمرشحات",
  clearFilters: "مسح المرشحات",
  columnMoveInstructions:
    "لنقل عمود، ركّز على عنوانه واضغط مسافة. استخدم مفاتيح الأسهم لاختيار مكانه الجديد، ثم اضغط مسافة للإفلات أو Escape للإلغاء.",
  columnPickedUp: ({ column, position, count }) =>
    `تم التقاط العمود ${column}، الموضع ${position} من ${count}.`,
  columnOver: ({ column, position, count }) =>
    `العمود ${column} فوق الموضع ${position} من ${count}.`,
  columnNotOver: ({ column }) => `العمود ${column} ليس فوق أي عمود.`,
  columnMoved: ({ column, position, count }) =>
    `نُقل العمود ${column} إلى الموضع ${position} من ${count}.`,
  columnMoveCancelled: ({ column }) => `أُلغي نقل العمود ${column}.`,
}

function makeColumns(arabic: boolean): DataGridColumnDef<SampleRow>[] {
  const header = (key: string, english: string) =>
    arabic ? (arabicHeaders[key] ?? english) : english
  return [
    { accessorKey: "id", header: header("id", "Order"), size: 110 },
    ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
      accessorKey: field.key,
      header: header(field.key, field.header),
      dataType: field.dataType,
      formatOptions:
        arabic && field.dataType === "currency"
          ? { currency: "EGP" }
          : undefined,
      size: field.dataType === "datetime" ? 200 : 150,
    })),
  ]
}

export function RightToLeftExample() {
  const rows = useMemo(() => makeSampleRows(100_000), [])
  const [arabic, setArabic] = useState(true)
  const columns = useMemo(() => makeColumns(arabic), [arabic])
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button
          type="button"
          className="rounded-md border border-border px-2 py-1 hover:bg-muted"
          onClick={() => setArabic((on) => !on)}
        >
          {arabic
            ? "Show in English (left to right)"
            : "Show in Arabic (right to left)"}
        </button>
      </div>
      <div
        lang={arabic ? "ar-EG" : "en"}
        className="flex min-h-0 flex-1 flex-col"
      >
        <DataGrid
          aria-label={arabic ? "طلبات نموذجية" : "Sample orders"}
          data={rows}
          columns={columns}
          getRowId={(row) => row.id}
          direction={arabic ? "rtl" : "ltr"}
          locale={arabic ? "ar-EG" : undefined}
          text={arabic ? arabicText : undefined}
          enableRowSelection
          initialState={{
            columnPinning: { start: ["id"], end: [] },
            sorting: [
              { id: "status", desc: false },
              { id: "price", desc: true },
            ],
          }}
          className="min-h-80 flex-1"
        />
      </div>
      <p className="text-sm text-muted-foreground">
        In Arabic the Grid runs right to left: columns start at the right, the
        pinned Order column sticks to the right edge and horizontal scrolling is
        mirrored. Built-in text (Yes/No, sort order, column move announcements)
        comes from the <code>text</code> table.
      </p>
    </div>
  )
}
