import { Icon } from '@iconify/react';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material';
import React from 'react';
import { useRef } from 'react';
import {
  BehaviorConfig,
  DuplicateConfig,
  InputFieldConfig,
  OutputConfig,
  RowRecord,
} from '../Form';
import MultiRowForm from '../Form/components/MultiRowForm';
import { useDialogHandler } from './useDialogHandler';

// 对话框尺寸预设
export type DialogSizePreset = 'small' | 'medium' | 'large' | 'full';

// 对话框尺寸配置
export interface DialogSizeConfig {
  preset?: DialogSizePreset;
  width?: string;
  maxWidth?: string;
}

// 组件 Props
export interface MultiRowFormEditorV2Props {
  // 字段配置
  fields: InputFieldConfig[];

  // select 静态数据
  resRecord?: Record<string, Record<string, string>>;

  // 行数据配置
  initialRows?: RowRecord[];
  defaultRow?: Partial<RowRecord>;

  // 验证配置
  validateRow?: (row: RowRecord, allRows: RowRecord[]) => Record<string, string>;
  validateAll?: (rows: RowRecord[]) => boolean;

  // 重复检测配置
  duplicateConfig?: DuplicateConfig;

  // 输出配置
  outputConfig?: OutputConfig;

  // 行为配置
  behavior?: BehaviorConfig;

  // 回调
  onConfirm?: (data: any) => void;
  onCancel?: () => void;
  onRowsChange?: (rows: RowRecord[]) => void;

  // UI 配置
  title?: string;
  description?: React.ReactNode;
  buttonLabel?: string;
  buttonIcon?: string;
  buttonDescription?: string;
  buttonStyle?: 'icon' | 'button' | 'outlined' | 'contained';
  dialogSize?: DialogSizePreset | DialogSizeConfig;
}

// 预设值映射
const DIALOG_SIZE_PRESETS: Record<DialogSizePreset, { width: string; maxWidth: string }> = {
  small: { width: '50vw', maxWidth: '600px' },
  medium: { width: '70vw', maxWidth: '900px' },
  large: { width: '90vw', maxWidth: '1600px' },
  full: { width: '95vw', maxWidth: 'none' },
};

/**
 * MultiRowFormEditorV2 组件
 *
 * 基于 MultiRowForm 的多行表单编辑器，提供 Dialog 包装和灵活的 UI 配置。
 *
 * @example
 * ```tsx
 * <MultiRowFormEditorV2
 *   fields={[
 *     { id: 'name', label: 'Name', type: 'text', required: true },
 *     { id: 'type', label: 'Type', inputType: 'select', selectFn: () => ['A', 'B', 'C'] },
 *   ]}
 *   onConfirm={handleConfirm}
 * />
 * ```
 */
export function MultiRowFormEditorV2({
  fields,
  resRecord,
  initialRows,
  defaultRow,
  validateRow,
  validateAll,
  duplicateConfig,
  outputConfig,
  behavior,
  onConfirm,
  onCancel,
  onRowsChange,
  title,
  description,
  buttonLabel,
  buttonIcon = 'mdi:plus-circle',
  buttonDescription,
  buttonStyle = 'contained',
  dialogSize = 'large', // 'small' | 'medium' | 'large' | 'full';
}: MultiRowFormEditorV2Props) {
  const { t } = useTranslation('kube-ovn-plugin');
  const multiRowFormRef = useRef<any>(null);

  // 计算对话框尺寸
  const dialogSizeStyles = React.useMemo(() => {
    if (typeof dialogSize === 'string') {
      return DIALOG_SIZE_PRESETS[dialogSize] || DIALOG_SIZE_PRESETS.large;
    }
    const preset = DIALOG_SIZE_PRESETS[dialogSize.preset || 'large'];
    return {
      width: dialogSize.width || preset.width,
      maxWidth: dialogSize.maxWidth || preset.maxWidth,
    };
  }, [dialogSize]);

  // 对话框状态和事件处理器
  const { open, handleOpen, handleClose, handleRowsChange, handleConfirm } = useDialogHandler({
    onConfirm,
    onCancel,
    onRowsChange,
  });

  // Handle confirm by calling MultiRowForm's handleConfirm
  const handleConfirmClick = () => {
    if (multiRowFormRef.current?.handleConfirm) {
      multiRowFormRef.current.handleConfirm();
    }
  };

  console.log('test 321 MultiRowFormEditorV2 002 :');

  return (
    <>
      {buttonStyle === 'icon' && (
        <Tooltip title={buttonDescription || t('Add {{ buttonLabel }}', { buttonLabel })}>
          <IconButton onClick={handleOpen} color="primary" size="medium">
            <Icon icon={buttonIcon} />
          </IconButton>
        </Tooltip>
      )}
      {buttonStyle === 'button' && (
        <Button
          variant="contained"
          color="primary"
          onClick={handleOpen}
          startIcon={<Icon icon={buttonIcon} />}
        >
          {t('Add')}
        </Button>
      )}
      {buttonStyle === 'outlined' && (
        <Button
          variant="outlined"
          color="primary"
          size="small"
          startIcon={<Icon icon={buttonIcon} />}
          onClick={handleOpen}
        >
          {buttonLabel || t('Add')}
        </Button>
      )}
      {buttonStyle === 'contained' && (
        <Button
          variant="contained"
          color="primary"
          size="small"
          startIcon={<Icon icon={buttonIcon} />}
          fullWidth
          onClick={handleOpen}
        >
          {buttonLabel || t('Add')}
        </Button>
      )}

      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth={false}
        PaperProps={{
          sx: {
            width: dialogSizeStyles.width,
            maxWidth: dialogSizeStyles.maxWidth,
          },
        }}
      >
        <DialogTitle>{title || t('Add Items')}</DialogTitle>
        <DialogContent>
          <Grid container direction="column" spacing={1}>
            {description && (
              <Grid item>
                <Typography variant="subtitle2">{description}</Typography>
              </Grid>
            )}
            <Grid item>
              <MultiRowForm
                ref={multiRowFormRef}
                fields={fields}
                resRecord={resRecord}
                initialRows={initialRows}
                defaultRow={defaultRow}
                validateRow={validateRow}
                validateAll={validateAll}
                duplicateConfig={duplicateConfig}
                outputConfig={outputConfig}
                behavior={behavior}
                onChange={handleRowsChange}
                onConfirm={handleConfirm}
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="secondary" variant="contained">
            {t('Cancel')}
          </Button>
          <Button onClick={handleConfirmClick} color="primary" variant="contained">
            {behavior?.confirmButtonText || t('Confirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

MultiRowFormEditorV2.displayName = 'MultiRowFormEditorV2';

// 导出 MultiRowForm 相关类型
export type {
  InputFieldConfig,
  RowRecord,
  DuplicateConfig,
  BehaviorConfig,
  OutputConfig,
} from '../Form';
