"use client"

import type { DataGridColumnDef } from "@prt-ts/advance-data-grid/headless"
import {
  makeSampleRows,
  sampleFields,
  sampleStatuses,
  type SampleRow,
  type SampleStatus,
} from "@workspace/sample-data"
import { useMemo, useState } from "react"

import {
  Button,
  Controls,
  DataGrid,
  Field,
  Heading,
  InlineField,
  InlineForm,
  Input,
  Note,
  Page,
  Select,
  SmallButton,
} from "@/examples/ui"

type Remember = "always" | "marked" | "never"

const sampleRows = makeSampleRows(5_000)

function EditOrder({
  order,
  onSave,
  onCancel,
}: {
  order: SampleRow
  onSave: (order: SampleRow) => void
  onCancel: () => void
}) {
  const [quantity, setQuantity] = useState(String(order.quantity))
  const [status, setStatus] = useState(order.status)
  return (
    <Page>
      <Heading>
        Edit order {order.id}: {order.product}
      </Heading>
      <InlineForm
        onSubmit={(event) => {
          event.preventDefault()
          onSave({ ...order, quantity: Number(quantity), status })
        }}
      >
        <Field>
          Quantity
          <Input
            type="number"
            min={0}
            required
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </Field>
        <Field>
          Status
          <Select
            value={status}
            onChange={(event) => setStatus(event.target.value as SampleStatus)}
          >
            {sampleStatuses.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </Select>
        </Field>
        <Button type="submit">Save and go back</Button>
        <Button type="button" onClick={onCancel}>
          Cancel
        </Button>
      </InlineForm>
      <Note>The Grid is gone from the page, as it is on another route.</Note>
    </Page>
  )
}

export function RememberStateExample() {
  const [orders, setOrders] = useState(sampleRows)
  const [openId, setOpenId] = useState<string | null>(null)
  const [away, setAway] = useState(false)
  const [remember, setRemember] = useState<Remember>("marked")

  const columns = useMemo<DataGridColumnDef<SampleRow>[]>(
    () => [
      { accessorKey: "id", header: "Order", size: 110 },
      {
        id: "edit",
        header: "Edit",
        size: 80,
        cell: ({ row, table }) => (
          <SmallButton
            aria-label={`Edit order ${row.original.id}`}
            onClick={() => {
              table.markReturn()
              setOpenId(row.original.id)
            }}
          >
            Edit
          </SmallButton>
        ),
      },
      ...sampleFields.map((field): DataGridColumnDef<SampleRow> => ({
        accessorKey: field.key,
        header: field.header,
        dataType: field.dataType,
        filter: field.key === "status" ? "set" : undefined,
        size: field.dataType === "datetime" ? 200 : 140,
      })),
    ],
    []
  )

  const open = orders.find((order) => order.id === openId)
  if (open) {
    return (
      <EditOrder
        order={open}
        onCancel={() => setOpenId(null)}
        onSave={(saved) => {
          setOrders((old) =>
            old.map((order) => (order.id === saved.id ? saved : order))
          )
          setOpenId(null)
        }}
      />
    )
  }
  if (away) {
    return (
      <Page>
        <Heading>Another page</Heading>
        <Controls>
          <Button onClick={() => setAway(false)}>Open the orders</Button>
        </Controls>
      </Page>
    )
  }
  return (
    <Page>
      <Controls>
        <InlineField>
          Remember where I was
          <Select
            value={remember}
            onChange={(event) => setRemember(event.target.value as Remember)}
          >
            <option value="marked">After Edit only</option>
            <option value="always">Every time</option>
            <option value="never">Never</option>
          </Select>
        </InlineField>
        <Button onClick={() => setAway(true)}>Go to another page</Button>
        <Note>Search, sort and scroll, then edit an order and come back.</Note>
      </Controls>
      <DataGrid
        aria-label="Orders that remember your place"
        data={orders}
        columns={columns}
        getRowId={(order) => order.id}
        rememberState={
          remember !== "never" && {
            key: "remember-state-example",
            when: remember,
          }
        }
        quickSearch
        groupPanel
      />
    </Page>
  )
}
