import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import ActionButton from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  TextField,
  Typography,
} from '@mui/material';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import React from 'react';

// 字段类型定义
export type FieldType = 'text' | 'select' | 'number' | 'boolean' | 'hidden';

// 字段配置接口
export interface RowFieldConfig {
  key: string; // 字段 key
  type: FieldType; // 字段类型
  label?: string; // 显示标签
  gridXs?: number; // Grid 宽度
  gridSm?: number;
  gridMd?: number;
  gridLg?: number;
  defaultValue?: any; // 默认值
  options?: string[]; // Select 选项
  required?: boolean; // 是否必填
  placeholder?: string; // 占位符
  hidden?: boolean; // 是否隐藏（UI不显示但需要值）
  validation?: (value: any, row?: RowRecord, allRows?: RowRecord[]) => string | null; // 自定义校验（支持跨字段验证）
  disabled?: boolean; // 是否禁用（静态）
  dynamicDisabled?: (row: RowRecord, allRows: RowRecord[]) => boolean; // 动态禁用逻辑（基于其他字段值）
  multiline?: boolean; // 是否多行文本
  rows?: number; // 多行文本行数
  helperText?: string; // 帮助文本
  dynamicHelperText?: (row: RowRecord, allRows: RowRecord[]) => string | null; // 动态帮助文本（基于其他字段值）
}

// 行记录接口
export interface RowRecord {
  id: string; // 行唯一标识
  [key: string]: any; // 动态字段
}

// 错误信息接口
export interface RowErrors {
  [id: string]: {
    [field: string]: string | undefined;
  };
}

// 重复检测配置
export interface DuplicateConfig {
  enabled: boolean; // 是否启用重复检测
  fields?: string[]; // 用于检测重复的字段数组，默认全部字段
  customCheck?: (records: RowRecord[]) => Set<string>; // 自定义重复检测逻辑
}

// 输出配置
export interface OutputConfig {
  transform?: (records: RowRecord[]) => any[]; // 数据转换函数
  excludeFields?: string[]; // 输出时排除的字段（如 id）
  renameFields?: Record<string, string>; // 字段重命名映射
}

// 行为配置
export interface BehaviorConfig {
  minRows?: number; // 最少行数（默认1）
  maxRows?: number; // 最大行数（默认无限制）
  addButtonText?: string; // 添加按钮文本
  removeButtonIcon?: React.ReactNode; // 删除按钮图标
  showAddButton?: boolean; // 是否显示添加按钮
  showDeleteButton?: boolean; // 是否显示删除按钮
  confirmButtonText?: string; // 确认按钮文本
  cancelButtonText?: string; // 取消按钮文本
}

// 对话框尺寸预设
export type DialogSizePreset = 'small' | 'medium' | 'large' | 'full';

// 对话框尺寸配置
export interface DialogSizeConfig {
  preset?: DialogSizePreset; // 预设尺寸
  width?: string; // 自定义宽度，优先级高于 preset
  maxWidth?: string; // 自定义最大宽度，优先级高于 preset
}

// 预设值映射
const DIALOG_SIZE_PRESETS: Record<DialogSizePreset, { width: string; maxWidth: string }> = {
  small: { width: '50vw', maxWidth: '600px' },
  medium: { width: '70vw', maxWidth: '900px' },
  large: { width: '90vw', maxWidth: '1600px' },
  full: { width: '95vw', maxWidth: 'none' },
};

// 组件 Props
export interface MultiRowFormEditorProps {
  // 行字段配置
  fields: RowFieldConfig[];

  // 行数据配置
  initialRows?: RowRecord[];
  defaultRow?: Partial<RowRecord>;

  // 验证配置
  validateRow?: (row: RowRecord) => Record<string, string>;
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
  dialogSize?: DialogSizePreset | DialogSizeConfig; // 对话框尺寸，支持预设或自定义
}

// 生成唯一 ID
const generateId = () => `row-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// 获取默认行值
const getDefaultRowValues = (
  fieldConfigs: RowFieldConfig[],
  customDefault?: Partial<RowRecord>
): RowRecord => {
  const values: Record<string, any> = {};
  fieldConfigs.forEach(field => {
    if (field.defaultValue !== undefined) {
      values[field.key] = field.defaultValue;
    }
  });
  return { ...values, ...customDefault };
};

/**
 * 通用多行表单编辑器组件
 */
export function MultiRowFormEditor({
  fields,
  initialRows,
  defaultRow,
  validateRow,
  validateAll,
  duplicateConfig = { enabled: true },
  outputConfig,
  behavior = {
    minRows: 1,
    showAddButton: true,
    showDeleteButton: true,
  },
  onConfirm,
  onCancel,
  onRowsChange,
  title,
  description,
  buttonLabel,
  buttonIcon = 'mdi:plus-circle',
  buttonDescription,
  dialogSize = 'large',
}: MultiRowFormEditorProps) {
  const { t } = useTranslation('kube-ovn-plugin');
  console.log('AddSGRuleButton MultiRowFormEditor ');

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

  // 状态管理
  const [open, setOpen] = React.useState(false);
  const [rows, setRows] = React.useState<RowRecord[]>(() => {
    if (initialRows && initialRows.length > 0) {
      return initialRows;
    }
    // 生成默认行
    const rowId = generateId();
    const row: RowRecord = {
      id: rowId,
      ...getDefaultRowValues(fields, defaultRow),
    };
    return [row];
  });
  const [errors, setErrors] = React.useState<RowErrors>({});
  const [duplicates, setDuplicates] = React.useState<Set<string>>(new Set());
  const [hasValidationError, setHasValidationError] = React.useState(false);

  // 验证单行记录
  const validateRecord = (record: RowRecord): Record<string, string> => {
    const newErrors: Record<string, string> = {};

    // 先执行外部传入的 validateRow（如果有）
    if (validateRow) {
      const externalErrors = validateRow(record);
      Object.assign(newErrors, externalErrors);
    }

    // 执行内置字段验证
    fields.forEach(field => {
      if (field.hidden || field.type === 'hidden') return;

      const value = record[field.key];

      // 必填验证（如果外部验证没有覆盖该字段）
      if (field.required && (value === undefined || value === null || value === '')) {
        if (!newErrors[field.key]) {
          newErrors[field.key] = `${field.label || field.key} is required`;
        }
      }

      // 自定义验证（支持跨字段验证）
      console.log(
        'validateRecord:',
        field.key,
        'value:',
        value,
        'hasValidation:',
        !!field.validation
      );
      if (value && field.validation) {
        const error = field.validation(value, record, rows);
        console.log('validateRecord error for', field.key, ':', error);
        if (error) {
          newErrors[field.key] = error;
        }
      }

      // 类型验证
      if (field.type === 'number' && value !== '' && value !== undefined && value !== null) {
        if (isNaN(Number(value))) {
          if (!newErrors[field.key]) {
            newErrors[field.key] = `${field.label || field.key} must be a number`;
          }
        }
      }
    });

    return newErrors;
  };

  // 验证所有记录并检查重复
  const validateAllRecords = (): boolean => {
    console.log('validateAllRecords called');
    const newErrors: RowErrors = {};
    const duplicateIds = new Set<string>();

    // 验证每行
    rows.forEach(record => {
      console.log('Validating record:', record);
      newErrors[record.id] = validateRecord(record);
    });

    // 检测重复
    if (duplicateConfig.enabled) {
      if (duplicateConfig.customCheck) {
        duplicateConfig.customCheck(rows).forEach(id => duplicateIds.add(id));
      } else {
        const recordMap = new Map<string, string[]>();
        const checkFields = duplicateConfig.fields || fields.map(f => f.key);

        rows.forEach(record => {
          // 构建唯一键
          const uniqueKey = checkFields.map(field => record[field]).join('|');
          if (!recordMap.has(uniqueKey)) {
            recordMap.set(uniqueKey, []);
          }
          recordMap.get(uniqueKey)!.push(record.id);
        });

        // 标记重复的记录
        recordMap.forEach(ids => {
          if (ids.length > 1) {
            ids.forEach(id => duplicateIds.add(id));
          }
        });
      }
    }

    setErrors(newErrors);
    setDuplicates(duplicateIds);

    // 检查是否有验证错误
    const hasErrors = Object.values(newErrors).some(err => Object.keys(err).length > 0);

    // 检查自定义验证
    let customValid = true;
    if (validateAll) {
      customValid = validateAll(rows);
    }

    console.log('validateAllRecords result:', { hasErrors, duplicateIds, customValid });
    return !hasErrors && duplicateIds.size === 0 && customValid;
  };

  // 添加新行
  const addRow = () => {
    if (behavior.maxRows && rows.length >= behavior.maxRows) {
      return;
    }

    const rowId = generateId();
    const newRow: RowRecord = {
      id: rowId,
      ...getDefaultRowValues(fields, defaultRow),
    };

    setRows(prev => {
      const newRows = [...prev, newRow];
      onRowsChange?.(newRows);
      return newRows;
    });
  };

  // 删除行
  const removeRow = (id: string) => {
    const minRows = behavior.minRows ?? 1;
    if (rows.length <= minRows) {
      return;
    }

    setRows(prev => {
      const newRows = prev.filter(row => row.id !== id);
      setErrors(prevErrors => {
        const newErrors = { ...prevErrors };
        delete newErrors[id];
        return newErrors;
      });
      onRowsChange?.(newRows);
      return newRows;
    });
  };

  // 更新行字段
  const updateRowField = (id: string, fieldKey: string, value: any) => {
    setRows(prev => {
      const newRows = prev.map(row => (row.id === id ? { ...row, [fieldKey]: value } : row));

      // 清除该字段的错误
      setErrors(prevErrors => ({
        ...prevErrors,
        [id]: {
          ...(prevErrors[id] || {}),
          [fieldKey]: undefined,
        },
      }));

      // 清除重复标记（当相关字段更新时）
      if (duplicateConfig.enabled && !duplicateConfig.customCheck) {
        const checkFields = duplicateConfig.fields || fields.map(f => f.key);
        if (checkFields.includes(fieldKey)) {
          setDuplicates(new Set());
        }
      }

      onRowsChange?.(newRows);
      return newRows;
    });
  };

  // 处理确认
  const handleConfirm = () => {
    console.log('handleConfirm called, rows:', rows);
    const isValid = validateAllRecords();
    console.log('isValid:', isValid);

    if (isValid) {
      let outputData = rows;

      // 应用输出转换
      if (outputConfig?.transform) {
        outputData = outputConfig.transform(rows);
      } else {
        // 默认处理：排除隐藏字段和 id
        const visibleFields = fields.filter(f => f.type !== 'hidden' && !f.hidden).map(f => f.key);
        outputData = rows.map(row => {
          const newRow: any = {};
          visibleFields.forEach(key => {
            newRow[key] = row[key];
          });
          return newRow;
        });

        // 字段重命名
        if (outputConfig?.renameFields) {
          outputData = outputData.map(row => {
            const newRow: any = {};
            Object.keys(row).forEach(key => {
              const newKey = outputConfig.renameFields?.[key] || key;
              newRow[newKey] = row[key];
            });
            return newRow;
          });
        }

        // 排除字段
        if (outputConfig?.excludeFields) {
          outputData = outputData.map(row => {
            const newRow: any = {};
            Object.keys(row)
              .filter(key => !outputConfig.excludeFields?.includes(key))
              .forEach(key => {
                newRow[key] = row[key];
              });
            return newRow;
          });
        }
      }

      console.log('MultiRowForm output:', outputData);

      if (onConfirm) {
        onConfirm(outputData);
      }

      handleClose();
    } else {
      setHasValidationError(true);
    }
  };

  // 关闭对话框
  const handleClose = () => {
    setOpen(false);
    setHasValidationError(false);
    // 不重置行数据，保留用户输入
    if (onCancel) {
      onCancel();
    }
  };

  // 完全重置对话框状态
  const handleReset = () => {
    const rowId = generateId();
    setRows([
      {
        id: rowId,
        ...getDefaultRowValues(fields, defaultRow),
      },
    ]);
    setErrors({});
    setDuplicates(new Set());
    setHasValidationError(false);
  };

  // 渲染字段
  const renderField = (row: RowRecord, field: RowFieldConfig) => {
    const error = errors[row.id]?.[field.key];
    const hasDuplicate = duplicates.has(row.id);

    // 隐藏字段不渲染
    if (field.type === 'hidden' || field.hidden) {
      return null;
    }

    // 计算动态禁用状态
    const isDynamicDisabled = field.dynamicDisabled ? field.dynamicDisabled(row, rows) : false;
    const isDisabled = field.disabled || isDynamicDisabled;

    // 计算动态帮助文本
    const dynamicHelperText = field.dynamicHelperText ? field.dynamicHelperText(row, rows) : null;
    const finalHelperText = dynamicHelperText || field.helperText;

    const commonProps = {
      label: field.label || field.key,
      error: !!error,
      disabled: isDisabled,
      fullWidth: true,
      size: 'small' as const,
    };

    // 根据字段类型渲染
    switch (field.type) {
      case 'select':
        return (
          <FormControl {...commonProps} variant="outlined">
            <InputLabel>{field.label || field.key}</InputLabel>
            <Select
              value={row[field.key] || field.defaultValue || ''}
              label={field.label || field.key}
              onChange={e => updateRowField(row.id, field.key, e.target.value)}
            >
              {field.options?.map(option => (
                <MenuItem key={option} value={option}>
                  {option}
                </MenuItem>
              ))}
            </Select>
            {error && (
              <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
                {error}
              </Typography>
            )}
          </FormControl>
        );

      case 'boolean':
        return (
          <FormControl {...commonProps} variant="outlined">
            <InputLabel>{field.label || field.key}</InputLabel>
            <Select
              value={String(row[field.key] ?? field.defaultValue ?? false)}
              label={field.label || field.key}
              onChange={e => updateRowField(row.id, field.key, e.target.value === 'true')}
            >
              <MenuItem value="true">true</MenuItem>
              <MenuItem value="false">false</MenuItem>
            </Select>
            {error && (
              <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
                {error}
              </Typography>
            )}
          </FormControl>
        );

      case 'number':
        return (
          <>
            <TextField
              {...commonProps}
              type="number"
              value={row[field.key] ?? field.defaultValue ?? ''}
              placeholder={field.placeholder}
              helperText={error || finalHelperText}
              onChange={e => updateRowField(row.id, field.key, e.target.value)}
            />
          </>
        );

      default:
        // text
        return (
          <>
            <TextField
              {...commonProps}
              type={field.type === 'number' ? 'number' : 'text'}
              value={row[field.key] ?? field.defaultValue ?? ''}
              placeholder={field.placeholder}
              helperText={error || finalHelperText}
              multiline={field.multiline}
              rows={field.rows}
              onChange={e => updateRowField(row.id, field.key, e.target.value)}
            />
          </>
        );
    }
  };

  // 计算删除按钮是否禁用
  const isRemoveDisabled = (behavior.minRows ?? 1) >= rows.length;

  // 计算添加按钮是否禁用
  const isAddDisabled = behavior.maxRows ? rows.length >= behavior.maxRows : false;

  return (
    <>
      {buttonLabel ? (
        <ActionButton
          description={buttonDescription || t('Add {{ buttonLabel }}', { buttonLabel })}
          onClick={() => {
            setOpen(true);
            handleReset();
          }}
          buttonStyle="menu"
          icon={buttonIcon}
        />
      ) : (
        <Button
          variant="contained"
          color="primary"
          startIcon={<span style={{ fontSize: '18px', lineHeight: 1 }}>+</span>}
          onClick={() => {
            setOpen(true);
            handleReset();
          }}
        >
          {t('Add')}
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
            {rows.map(row => (
              <Grid
                item
                key={row.id}
                sx={{
                  p: 1.5,
                  border: duplicates.has(row.id) ? '2px solid #f44336' : '1px solid #e0e0e0',
                  borderRadius: 0.5,
                  bgcolor: duplicates.has(row.id) ? '#fff5f5' : 'inherit',
                }}
              >
                {duplicates.has(row.id) && (
                  <Typography color="error" variant="caption" sx={{ display: 'block', mb: 0.5 }}>
                    {t('Duplicate record')}
                  </Typography>
                )}
                <Grid container spacing={1.5} alignItems="center" justifyContent="flex-start">
                  {fields
                    .filter(field => field.type !== 'hidden' && !field.hidden)
                    .map(field => (
                      <Grid
                        item
                        key={field.key}
                        xs={field.gridXs}
                        sm={field.gridSm}
                        md={field.gridMd}
                        lg={field.gridLg}
                      >
                        {renderField(row, field)}
                      </Grid>
                    ))}
                  {behavior.showDeleteButton !== false && (
                    <Grid item xs="auto" sx={{ ml: 0.5 }}>
                      <IconButton
                        onClick={() => removeRow(row.id)}
                        disabled={isRemoveDisabled}
                        color="error"
                        size="small"
                      >
                        {behavior.removeButtonIcon || (
                          <span style={{ fontSize: '18px', lineHeight: 1 }}>✕</span>
                        )}
                      </IconButton>
                    </Grid>
                  )}
                </Grid>
              </Grid>
            ))}
            {behavior.showAddButton !== false && (
              <Grid item>
                <Button
                  startIcon={<span style={{ fontSize: '18px', lineHeight: 1 }}>+</span>}
                  onClick={addRow}
                  variant="outlined"
                  size="small"
                  disabled={isAddDisabled}
                >
                  {behavior.addButtonText || t('Add Another Row')}
                </Button>
              </Grid>
            )}
            {hasValidationError && (
              <Grid item>
                <Typography variant="caption" color="error">
                  {t('Please fix the errors before submitting.')}
                </Typography>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="secondary" variant="contained">
            {behavior.cancelButtonText || t('Cancel')}
          </Button>
          <Button onClick={handleConfirm} color="primary" variant="contained">
            {behavior.confirmButtonText || t('Add')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
