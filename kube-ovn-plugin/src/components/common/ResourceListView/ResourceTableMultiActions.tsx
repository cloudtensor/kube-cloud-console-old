import { KubeObject } from '@kinvolk/headlamp-plugin/lib/k8s/KubeObject';
import Grid from '@mui/material/Grid';
import { MRT_TableInstance } from 'material-react-table';
import { useCallback } from 'react';
import DeleteMultipleButton, { DeleteMultipleButtonProps } from './DeleteMultipleButton';

export interface ResourceTableMultiActionsProps<RowItem extends Record<string, any>> {
  table: MRT_TableInstance<RowItem>;
  deleteMultipleButtonProps?: Omit<DeleteMultipleButtonProps, 'items' | 'afterConfirm'>;
}

export default function ResourceTableMultiActions<RowItem extends Record<string, any>>(
  props: ResourceTableMultiActionsProps<RowItem>
) {
  const { table, deleteMultipleButtonProps } = props;

  const items = table.getSelectedRowModel().rows.map(t => t.original as unknown as KubeObject);

  const afterConfirm = useCallback(() => {
    table.resetRowSelection();
  }, [table]);

  return (
    <Grid container spacing={2}>
      <Grid item>
        <DeleteMultipleButton
          items={items}
          afterConfirm={afterConfirm}
          {...deleteMultipleButtonProps}
        />
      </Grid>
    </Grid>
  );
}
