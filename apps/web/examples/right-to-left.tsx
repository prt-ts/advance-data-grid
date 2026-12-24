"use client"

import {
  type DataGridColumnDef,
  type DataGridText,
} from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  type SampleRow,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import { Button, Controls, DataGrid, Fill, Note, Page } from "@/examples/ui"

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
    <Page>
      <Controls>
        <Button onClick={() => setArabic((on) => !on)}>
          {arabic
            ? "Show in English (left to right)"
            : "Show in Arabic (right to left)"}
        </Button>
      </Controls>
      <Fill lang={arabic ? "ar-EG" : "en"}>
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
        />
      </Fill>
      <Note>
        In Arabic the Grid runs right to left: columns start at the right, the
        pinned Order column sticks to the right edge and horizontal scrolling is
        mirrored. Built-in text (Yes/No, sort order, column move announcements)
        comes from the <code>text</code> table.
      </Note>
    </Page>
  )
}
