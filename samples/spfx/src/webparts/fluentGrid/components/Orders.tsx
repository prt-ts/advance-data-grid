import * as React from 'react';
import { FluentProvider, webDarkTheme, webLightTheme } from '@fluentui/react-components';
import { DataGrid, type DataGridColumnDef } from '@prt-ts/advance-data-grid/fluent';

interface IOrder {
  id: number;
  product: string;
  region: string;
  quantity: number;
}

const products: string[] = ['Lamp', 'Chair', 'Desk', 'Shelf'];
const regions: string[] = ['North', 'South', 'East'];

const orders: IOrder[] = Array.from({ length: 1000 }, (_, index) => ({
  id: index + 1,
  product: products[index % products.length],
  region: regions[index % regions.length],
  quantity: (index * 7) % 50
}));

const columns: DataGridColumnDef<IOrder>[] = [
  { accessorKey: 'id', header: 'Order', dataType: 'number', size: 100 },
  { accessorKey: 'product', header: 'Product', editable: true },
  {
    accessorKey: 'region',
    header: 'Region',
    dataType: 'select',
    editable: true,
    editorOptions: regions
  },
  { accessorKey: 'quantity', header: 'Quantity', dataType: 'number', editable: true }
];

export interface IOrdersProps {
  isDarkTheme: boolean;
}

export const Orders: React.FunctionComponent<IOrdersProps> = ({ isDarkTheme }) => (
  <FluentProvider theme={isDarkTheme ? webDarkTheme : webLightTheme}>
    <DataGrid
      aria-label="Orders"
      data={orders}
      columns={columns}
      getRowId={(order) => String(order.id)}
      editOwnership="uncontrolled"
      enableFilterRow
      quickSearch
      csvExport
      style={{ height: 480 }}
    />
  </FluentProvider>
);
