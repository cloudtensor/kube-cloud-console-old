import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import {
  Alert,
  Box,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { SelectChangeEvent } from '@mui/material/Select';
import { styled } from '@mui/material/styles';
import React, { useCallback, useEffect, useState } from 'react';
import { mergeJsonFromPaths } from '../../jsonHelp';
import { generateShort8Uuid } from '../../utils';

// 常用验证规则
const createValidationRules = (t: any) => ({
  required: (value: any) => {
    if (value === undefined || value === null) {
      return { isValid: false, message: t('formField.required') };
    }
    if (typeof value === 'string') {
      return {
        isValid: value.trim().length > 0,
        message: t('formField.required'),
      };
    }
    if (typeof value === 'number') {
      return {
        isValid: !isNaN(value),
        message: t('formField.required'),
      };
    }
    return { isValid: true, message: t('formField.required') };
  },
  email: (value: string) => ({
    isValid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    message: t('formField.email'),
  }),
  number: (value: any) => ({
    isValid: !isNaN(Number(value)),
    message: t('formField.number'),
  }),
  minLength: (min: number) => (value: any) => {
    if (typeof value !== 'string') {
      return { isValid: false, message: t('formField.minLength', { min }) };
    }
    return {
      isValid: value.length >= min,
      message: t('formField.minLength', { min }),
    };
  },
  maxLength: (max: number) => (value: any) => {
    if (typeof value !== 'string') {
      return { isValid: false, message: t('formField.maxLength', { max }) };
    }
    return {
      isValid: value.length <= max,
      message: t('formField.maxLength', { max }),
    };
  },
  ipv4Cidr: (value: string) => {
    // IPv4 CIDR 格式验证: x.x.x.x/xx
    const cidrPattern = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/;
    if (!cidrPattern.test(value)) {
      return { isValid: false, message: t('formField.ipv4Cidr') };
    }
    // 验证 IP 地址部分
    const [ipPart] = value.split('/');
    const octets = ipPart.split('.');
    for (const octet of octets) {
      const num = parseInt(octet, 10);
      if (num < 0 || num > 255) {
        return { isValid: false, message: t('formField.ipv4Cidr') };
      }
    }
    // 验证子网掩码部分
    const prefixLength = parseInt(value.split('/')[1], 10);
    if (prefixLength < 0 || prefixLength > 32) {
      return { isValid: false, message: t('formField.ipv4Cidr') };
    }
    return { isValid: true, message: t('formField.ipv4Cidr') };
  },
  ipv4: (value: string) => {
    // IPv4 地址验证: x.x.x.x
    const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipv4Pattern.test(value)) {
      return { isValid: false, message: t('formField.ipv4') };
    }
    const octets = value.split('.');
    for (const octet of octets) {
      const num = parseInt(octet, 10);
      if (num < 0 || num > 255) {
        return { isValid: false, message: t('formField.ipv4') };
      }
    }
    return { isValid: true, message: t('formField.ipv4') };
  },
  port: (value: string | number) => {
    // 网络端口验证: 1-65535
    const port = typeof value === 'string' ? parseInt(value, 10) : value;
    if (isNaN(port)) {
      return { isValid: false, message: t('formField.port') || '请输入有效的端口号(1-65535)' };
    }
    if (port < 1 || port > 65535) {
      return { isValid: false, message: t('formField.port') || '端口号必须在1-65535之间' };
    }
    return { isValid: true, message: '' };
  },
});

// 输入字段配置接口
interface InputFieldConfig {
  id: string;
  label: string;
  type?: 'text' | 'number' | 'email' | 'password' | 'boolean';
  required?: boolean;
  defaultValue?: string | boolean | number;
  defaultValuePrefix?: string;
  validation?: (value: string | number | boolean) => { isValid: boolean; message?: string };
  placeholder?: string;
  helperText?: string;
  rows?: number; // 多行文本
  multiline?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  inputType?: string;
  resKey?: string;
  selectFn?: () => string[];
  byDepends?: string; // 依赖字段，用于动态获取 resRecord 中的 key
  dependsOn?: string;
  withValues?: Record<string, string | any>;
  // 布局配置
  gridXs?: number; // 超小屏幕（xs）占用的列数，默认 12
  gridSm?: number; // 小屏幕（sm）占用的列数
  gridMd?: number; // 中等屏幕（md）占用的列数，默认 6
  gridLg?: number; // 大屏幕（lg）占用的列数
  gridXl?: number; // 超大屏幕（xl）占用的列数
  mutuallyExclusiveWith?: string; // 互斥字段 ID，只能设置其中一个
}

// 错误状态接口   string: string or null
interface ValidationError {
  [key: string]: string | null;
}

interface JsonInputFormProps {
  fields?: InputFieldConfig[]; // 输入字段配置
  onChange?: (value: string | undefined) => void;
  canSubmit?: (canSubmit: boolean) => void;
  onValidationChange?: (isValid: boolean) => void;
  initialData?: Record<string, string | number | boolean>;
  resRecord?: Record<string, Record<string, string>>;
  showPreview?: boolean;
}

// box 带 滚动
const BoxWithScroll = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  overflow: 'hidden',
});

const JsonPreview = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2), // 组件内边距
  marginTop: theme.spacing(2), // 组件外边距
  backgroundColor: theme.palette.grey[50], // 背景颜色
  fontFamily: 'monospace', // 字体
  whiteSpace: 'pre-wrap', // 换行
  wordBreak: 'break-all', // 断行
  flex: 1,
  minHeight: 200,
  overflow: 'auto', // 超出部分滚动
}));

const JsonInputForm: React.FC<JsonInputFormProps> = ({
  fields,
  onChange,
  canSubmit,
  onValidationChange,
  initialData = {},
  resRecord,
  showPreview,
}) => {
  const { t } = useTranslation('kube-ovn-plugin');

  console.log('JsonInputForm resRecord : ', resRecord);

  // 初始化验证规则
  const validationRules = createValidationRules(t);

  // 初始化表单值，支持多种类型
  const initialValues = (fields || []).reduce((acc, field) => {
    let defaultValue: string | number | boolean = '';
    if (field.defaultValue !== undefined) {
      if (field.type === 'number') {
        defaultValue =
          typeof field.defaultValue === 'number' ? field.defaultValue : Number(field.defaultValue);
      } else if (field.type === 'boolean') {
        defaultValue =
          typeof field.defaultValue === 'boolean'
            ? field.defaultValue
            : field.defaultValue === 'true';
      } else {
        defaultValue = String(field.defaultValue);
      }
    }
    acc[field.id] = initialData[field.id] !== undefined ? initialData[field.id] : defaultValue;
    return acc;
  }, {} as Record<string, string | number | boolean>);

  const [uuidValue] = useState<string>(generateShort8Uuid());

  const [formValues, setFormValues] =
    useState<Record<string, string | number | boolean>>(initialValues);
  const [errors, setErrors] = useState<ValidationError>({});
  // 是否输入过，用于控制错误提示显示
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const lastOnChange = React.useRef(0);

  // 实时验证单个字段
  const validateField = useCallback(
    (fieldId: string, value: string | number | boolean): string | null => {
      const field = fields.find(f => f.id === fieldId);
      if (!field) return null;

      // 必填验证
      if (field.required) {
        if (value === undefined || value === null) {
          return validationRules.required('').message!;
        }
        if (typeof value === 'string') {
          if (value.trim().length === 0) {
            return validationRules.required('').message!;
          }
        } else if (typeof value === 'number') {
          if (isNaN(value)) {
            return validationRules.required('').message!;
          }
        } else if (typeof value === 'boolean') {
          // 布尔值始终有效（除非是 null/undefined）
          return null;
        }
      }

      // 如果有自定义验证规则，先将值转换为字符串再验证
      if (field.validation) {
        const result = field.validation(value);
        if (!result.isValid) {
          return result.message || t('formField.invalid');
        }
      }

      return null;
    },
    [fields, validationRules]
  );

  // 整体表单验证， 显示验证是否通过
  const validateForm = useCallback(
    (values: Record<string, string | number | boolean>): boolean => {
      let isValid = true;
      const newErrors: ValidationError = {};

      fields.forEach(field => {
        const error = validateField(field.id, values[field.id] || '');
        if (error) {
          newErrors[field.id] = error;
          isValid = false;
        } else {
          newErrors[field.id] = null;
        }
      });

      setErrors(newErrors);
      onValidationChange?.(isValid);
      return isValid;
    },
    [fields, validateField, onValidationChange]
  );

  const getWithValues = (fieldId: string) => {
    if (!fields || fields.length === 0) {
      return null;
    }
    const foundField = fields.find(field => field.id === fieldId);
    return foundField?.withValues || null;
  };

  const changeFormValues = (fieldId: string, value: string) => {
    setFormValues(prev => {
      // 根据 fieldId 找 field, 根据其类型转换 value 类型
      const field = fields.find(f => f.id === fieldId);
      let realValue: any = value;
      if (field) {
        if (field.type === 'number') {
          realValue = value === '' ? '' : Number(value);
        } else if (field.type === 'boolean') {
          realValue = value === 'true';
        }
      }

      const newValue = {
        ...prev,
        [fieldId]: realValue,
      };

      // 互斥字段处理：如果当前字段设置了值，清空互斥字段的值
      if (field?.mutuallyExclusiveWith) {
        const hasValue =
          realValue !== '' && realValue !== null && realValue !== undefined && realValue !== false;
        if (hasValue) {
          newValue[field.mutuallyExclusiveWith] = '';
        }
      }

      return newValue;
    });

    // 即时验证
    if (touched[fieldId]) {
      const error = validateField(fieldId, value);
      setErrors(prev => ({
        ...prev,
        [fieldId]: error,
      }));
    }
    canSubmit?.(false);
  };

  // 处理数字类型的输入变化
  const handleNumberChange = (fieldId: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = event.target.value;
    const numValue = inputValue === '' ? '' : Number(inputValue);
    changeFormValues(fieldId, numValue as any);
  };

  // 处理布尔类型的输入变化
  const handleBooleanChange = (fieldId: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    const boolValue = event.target.value === 'true';
    changeFormValues(fieldId, boolValue as any);
  };

  // 输入框变化处理
  const handleChange =
    (field: InputFieldConfig) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (field.type === 'number') {
        handleNumberChange(field.id)(event as React.ChangeEvent<HTMLInputElement>);
      } else if (field.defaultValue !== undefined && typeof field.defaultValue === 'boolean') {
        handleBooleanChange(field.id)(event as React.ChangeEvent<HTMLInputElement>);
      } else {
        const value = event.target.value;
        changeFormValues(field.id, value);
      }
    };
  const handleSelectChange = (fieldId: string) => (event: SelectChangeEvent<string>) => {
    const value = event.target.value; // 直接从 event.target.value 获取值
    changeFormValues(fieldId, value);
  };

  useEffect(() => {
    if (onChange) {
      window.clearTimeout(lastOnChange.current);
      lastOnChange.current = window.setTimeout(() => {
        if (validateForm(formValues)) {
          onChange?.(assembleJsonData());
          canSubmit?.(true);
        } else {
          canSubmit?.(false);
        }
      }, 500);
    }
  }, [formValues]);

  // 焦点失去处理
  const handleBlur = (fieldId: string) => () => {
    setTouched(prev => ({
      ...prev,
      [fieldId]: true,
    }));

    const error = validateField(fieldId, formValues[fieldId]);
    setErrors(prev => ({
      ...prev,
      [fieldId]: error,
    }));
  };

  // 组装JSON数据
  const assembleJsonData = useCallback(() => {
    const jsonObj: Record<string, any> = {};

    fields.forEach(field => {
      if (field.id.includes('ignoredThisValue')) {
        return;
      }
      const value = formValues[field.id];

      // 转换数据类型：根据 field.type 处理
      let retValue = null;
      if (field.type === 'number') {
        // 数字类型：空字符串转为 null，否则转为数字
        retValue = value === '' || value === undefined || value === null ? null : Number(value);
      } else if (typeof value === 'boolean') {
        // 布尔类型直接使用
        retValue = value;
      } else if (typeof value === 'number') {
        // 如果值本身是数字类型，直接使用
        retValue = isNaN(value) ? null : value;
      } else if (value === '') {
        // 空字符串转为 null
        retValue = null;
      } else {
        // 字符串类型直接使用
        retValue = value;
      }
      jsonObj[field.id] = retValue;

      const withValues = getWithValues(field.id);
      if (withValues) {
        if (retValue !== null) {
          for (const [key, value] of Object.entries(withValues)) {
            jsonObj[key] = value === '$thisValue' ? retValue : value;
          }
        } else {
          for (const [key] of Object.entries(withValues)) {
            if (key in jsonObj) {
              delete jsonObj[key];
            }
          }
          if (field.id in jsonObj) {
            delete jsonObj[field.id];
          }
        }
      }
    });

    const jsonList: Array<{ jsonpath: string; value: any }> = [];
    for (const key in jsonObj) {
      if (jsonObj.hasOwnProperty(key)) {
        jsonList.push({ jsonpath: key, value: jsonObj[key] });
      }
    }

    const retObj = mergeJsonFromPaths(jsonList);
    const ret = JSON.stringify(retObj, null, 2);

    return ret;
  }, [formValues, fields]);

  // 初始验证
  useEffect(() => {
    validateForm(formValues);

    // 处理 disabled 和 defaultValuePrefix 的字段，生成 uuid 并设置默认值
    fields.map(field => {
      if (field.disabled && field.defaultValuePrefix && !formValues[field.id]) {
        const defaultValue = `${field.defaultValuePrefix}${uuidValue}`;
        setFormValues(prev => ({
          ...prev,
          [field.id]: defaultValue,
        }));
      }
    });
  }, []);

  const isFormValid = Object.values(errors).every(error => error === null);
  const hasTouched = Object.values(touched).some(t => t);
  // 将表单值转换为显示用的字符串
  const getDisplayValue = (field: InputFieldConfig): string => {
    const value = formValues[field.id];

    if (value === undefined || value === null) {
      return '';
    }

    if (typeof value === 'boolean') {
      return value ? 'true' : 'false';
    }

    if (typeof value === 'number') {
      return String(value);
    }

    return String(value);
  };

  // 检查字段是否因互斥关系被禁用
  const isFieldDisabledByMutualExclusion = (fieldId: string): boolean => {
    const field = fields.find(f => f.id === fieldId);
    if (!field?.mutuallyExclusiveWith) return false;

    // 检查互斥字段是否有值
    const exclusiveFieldValue = formValues[field.mutuallyExclusiveWith];
    return (
      exclusiveFieldValue !== '' &&
      exclusiveFieldValue !== null &&
      exclusiveFieldValue !== undefined &&
      exclusiveFieldValue !== false
    );
  };

  return (
    <BoxWithScroll
      sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}
    >
      <Box sx={{ overflow: 'auto', flex: 'none', p: 3 }}>
        <Grid container spacing={3}>
          {fields.map(field => (
            <Grid
              item
              xs={field.gridXs ?? 12}
              sm={field.gridSm}
              md={field.gridMd ?? 6}
              lg={field.gridLg}
              xl={field.gridXl}
              key={field.id}
              hidden={field?.hidden || false}
            >
              {field.inputType === 'select' && field.resKey ? (
                <FormControl fullWidth>
                  <InputLabel variant="standard" htmlFor="uncontrolled-native"></InputLabel>
                  <Select
                    label={field.label}
                    value={getDisplayValue(field)}
                    onChange={handleSelectChange(field.id)}
                    onBlur={handleBlur(field.id)}
                    required={field.required}
                    error={!!errors[field.id] && touched[field.id]}
                    disabled={isFieldDisabledByMutualExclusion(field.id)}
                    inputProps={{
                      name: field.id,
                      id: `select-${field.id}`,
                    }}
                  >
                    {(() => {
                      const realResKey = field.dependsOn
                        ? (formValues[field.dependsOn] as string)
                        : field.resKey;
                      return resRecord &&
                        resRecord[realResKey] &&
                        Object.keys(resRecord[realResKey]).length > 0
                        ? Object.entries(resRecord[realResKey]).map(([k, v], index) => (
                            <MenuItem key={index} value={k}>
                              {k} ({v})
                            </MenuItem>
                          ))
                        : [
                            <MenuItem disabled key="no-options">
                              <em>{t('No options available')}</em>
                            </MenuItem>,
                          ];
                    })()}
                  </Select>
                </FormControl>
              ) : (
                <TextField
                  fullWidth
                  label={field.label}
                  // 是否可改变，可输入：被互斥字段禁用或字段本身的disabled
                  disabled={field?.disabled || false || isFieldDisabledByMutualExclusion(field.id)}
                  // 如果有defaultValuePrefix， 这根据前缀拼接8位uuid作为默认值
                  value={field.disabled ? getDisplayValue(field) : formValues[field.id]}
                  onChange={handleChange(field)}
                  onBlur={handleBlur(field.id)}
                  type={field.type || 'text'}
                  required={field.required}
                  error={!!errors[field.id] && touched[field.id]}
                  helperText={
                    errors[field.id] && touched[field.id] ? errors[field.id] : field.helperText
                  }
                  placeholder={field.placeholder}
                  multiline={field.multiline}
                  rows={field.rows}
                  variant="outlined"
                  size="small"
                />
              )}
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* 验证状态提示 */}
      {hasTouched && (
        <Box sx={{ flex: 0, mb: 2 }}>
          {isFormValid ? (
            <Alert severity="success">{t('formField.allValid')}</Alert>
          ) : (
            <Alert severity="error">{t('formField.hasErrors')}</Alert>
          )}
        </Box>
      )}

      {/* JSON预览 */}
      {showPreview && (
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          <Typography variant="subtitle2" sx={{ flex: '0 0 auto', mb: 1 }}>
            JSON预览:
          </Typography>
          <JsonPreview elevation={0}>{assembleJsonData()}</JsonPreview>
        </Box>
      )}
    </BoxWithScroll>
  );
};

export default JsonInputForm;
export { type InputFieldConfig, createValidationRules };
