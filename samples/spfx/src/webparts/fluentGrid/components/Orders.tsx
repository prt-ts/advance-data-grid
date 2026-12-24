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
  { accessorKey: 'product', header: 'Product' },
  { accessorKey: 'region', header: 'Region' },
  { accessorKey: 'quantity', header: 'Quantity', dataType: 'number' }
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
      style={{ height: 480 }}
    />
  </FluentProvider>
);
