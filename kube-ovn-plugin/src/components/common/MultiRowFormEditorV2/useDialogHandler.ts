import React from 'react';
import { RowRecord } from '../Form';

export interface UseDialogHandlerProps {
  onConfirm?: (rows: RowRecord[]) => void;
  onCancel?: () => void;
  onRowsChange?: (rows: RowRecord[]) => void;
}

export interface UseDialogHandlerReturn {
  open: boolean;
  handleOpen: () => void;
  handleClose: () => void;
  handleRowsChange: (rows: RowRecord[]) => void;
  handleConfirm: (rows: RowRecord[]) => void;
}

/**
 * 对话框状态和事件处理器 Hook
 *
 * 统一管理对话框的打开、关闭、行变化和确认操作
 */
export function useDialogHandler({
  onConfirm,
  onCancel,
  onRowsChange,
}: UseDialogHandlerProps): UseDialogHandlerReturn {
  const [open, setOpen] = React.useState(false);

  const handleOpen = React.useCallback(() => {
    setOpen(true);
  }, []);

  const handleClose = React.useCallback(() => {
    setOpen(false);
    if (onCancel) {
      onCancel();
    }
  }, [onCancel]); // onCancel

  const handleRowsChange = React.useCallback(
    (rows: RowRecord[]) => {
      if (onRowsChange) {
        onRowsChange(rows);
      }
    },
    [onRowsChange] // onRowsChange
  );

  const handleConfirm = React.useCallback(
    (rows: RowRecord[]) => {
      if (onConfirm) {
        onConfirm(rows);
      }
      handleClose();
    },
    [onConfirm, handleClose] // onConfirm, handleClose
  );

  return {
    open,
    handleOpen,
    handleClose,
    handleRowsChange,
    handleConfirm,
  };
}
