import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import {
  Alert,
  Autocomplete,
  Box,
  Checkbox,
  Chip,
  FormControl,
  FormHelperText,
  Grid,
  InputLabel,
  MenuItem,
  OutlinedInput,
  Paper,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { SelectChangeEvent } from '@mui/material/Select';
import { styled } from '@mui/material/styles';
import React, { useCallback, useEffect, useState } from 'react';
import { IGNORED_VALUE } from '../../constants';
import { mergeJsonFromPaths } from '../../utils/jsonUtil';
import { generateShort8Uuid } from '../../utils/utils';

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
  defaultValue?: string | boolean | number | string[];
  defaultValuePrefix?: string;
  validation?: (value: string | number | boolean | string[]) => {
    isValid: boolean;
    message?: string;
  };
  placeholder?: string;
  helperText?: string;
  rows?: number; // 多行文本
  multiline?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  inputType?: string;
  resKey?: string;
  getMenuItemContent?: (key: string, value: any) => string;
  selectFn?: () => string[];
  byDepends?: string; // 依赖字段，用于动态获取 resRecord 中的 key
  dependsOn?: string;
  withValues?: Record<string, string | any>;
  // selectFetch 相关配置
  FetchDataProvider?: React.ComponentType<{
    setResRecord: (data: Record<string, any>) => void;
    dependValue?: string;
    children?: React.ReactNode;
  }>;
  fetchDataKey?: string; // 缓存 key，默认用 field.id
  // 多选相关配置
  multiSelect?: boolean; // 标记为多选
  maxSelectCount?: number; // 最大可选数量，默认 5
  selectAll?: boolean; // 是否显示全选选项
  searchEnabled?: boolean; // 是否显示搜索框，默认 true
  multiValueFormat?: 'array' | 'object'; // 输出格式，默认 'array'
  // 布局配置
  gridXs?: number; // 超小屏幕（xs）占用的列数，默认 12
  gridSm?: number; // 小屏幕（sm）占用的列数
  gridMd?: number; // 中等屏幕（md）占用的列数，默认 6
  gridLg?: number; // 大屏幕（lg）占用的列数
  gridXl?: number; // 超大屏幕（xl）占用的列数
  inputWidth?: string; // 输入框宽度，如 '50%'、'30%'、'200px' 等，默认 '100%'
  mutuallyExclusiveWith?: string; // 互斥字段 ID，只能设置其中一个
  valueType?: 'string' | 'number' | 'boolean' | 'keyValueObject';
  keyValueObjectConfig?: {
    keyValueSeparator?: string; // 默认 '='
    jsonPath?: string; // 默认为 field.id
  };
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
    let defaultValue: string | number | boolean | string[] = '';
    if (field.multiSelect) {
      defaultValue = [];
      // 获取可用选项列表，用于过滤不存在的默认值
      let availableOptions: string[] = [];

      if (field.inputType === 'select') {
        // Select 格式：直接从 resRecord 获取选项
        const realResKey = field.dependsOn
          ? (initialData[field.dependsOn] as string)
          : field.resKey;
        const dataSource = resRecord?.[realResKey] || null;
        if (dataSource) {
          availableOptions = Object.keys(dataSource);
        }
      }

      // 处理多选默认值
      const rawValue =
        field.defaultValue !== undefined ? field.defaultValue : initialData[field.id];

      if (rawValue !== undefined && rawValue !== null) {
        let candidateValues: string[] = [];

        if (Array.isArray(rawValue)) {
          // 数组格式: ["zone=us-east-1"] 或 ["us-east-1"]
          candidateValues = rawValue;
        } else if (typeof rawValue === 'object' && rawValue !== null) {
          // 对象格式: { "zone": "us-east-1" } - 需要还原为 key=value 格式
          const separator = field.keyValueObjectConfig?.keyValueSeparator ?? '=';
          candidateValues = Object.entries(rawValue).map(([k, v]) => `${k}${separator}${v}`);
        } else if (typeof rawValue === 'string') {
          // 字符串格式: "zone=us-east-1" 或 "zone=us-east-1,zone=us-west-1"
          candidateValues = rawValue.split(',').filter(Boolean);
        }

        // 过滤：只保留在可用选项中存在的默认值
        if (availableOptions.length > 0) {
          defaultValue = candidateValues.filter(val => availableOptions.includes(String(val)));
        } else {
          defaultValue = candidateValues;
        }
      }
    } else if (field.defaultValue !== undefined) {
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
  }, {} as Record<string, string | number | boolean | string[]>);

  const [uuidValue] = useState<string>(generateShort8Uuid());

  const [formValues, setFormValues] =
    useState<Record<string, string | number | boolean | string[]>>(initialValues);
  const [errors, setErrors] = useState<ValidationError>({});
  // 是否输入过，用于控制错误提示显示
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  // 缓存通过 FetchDataProvider 获取的数据
  const [fetchedDataCache, setFetchedDataCache] = useState<Record<string, Record<string, any>>>({});
  console.log('LabelDataProvider fetchedDataCache : ', fetchedDataCache);

  const lastOnChange = React.useRef(0);

  // 实时验证单个字段
  const validateField = useCallback(
    (fieldId: string, value: string | number | boolean | string[]): string | null => {
      const field = fields.find(f => f.id === fieldId);
      if (!field) return null;

      // 必填验证
      if (field.required) {
        if (value === undefined || value === null) {
          return validationRules.required('').message!;
        }
        // 多选数组的必填验证
        if (field.multiSelect && Array.isArray(value)) {
          if (value.length === 0) {
            return validationRules.required('').message!;
          }
        } else if (typeof value === 'string') {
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
      // 多选字段不执行自定义验证（因为多选的验证逻辑已在必填验证中处理）
      if (field.validation && !field.multiSelect) {
        const result = field.validation(value);
        if (!result.isValid) {
          return result.message || t('formField.invalid');
        }
      }

      return null;
    },
    [fields, validationRules, t]
  );

  // 整体表单验证， 显示验证是否通过
  const validateForm = useCallback(
    (values: Record<string, string | number | boolean | string[]>): boolean => {
      let isValid = true;
      const newErrors: ValidationError = {};

      fields.forEach(field => {
        const value = values[field.id];
        // 多选字段直接传递数组值
        if (field.multiSelect) {
          const error = validateField(field.id, value || []);
          if (error) {
            newErrors[field.id] = error;
            isValid = false;
          } else {
            newErrors[field.id] = null;
          }
        } else {
          const error = validateField(field.id, value !== undefined ? value : '');
          if (error) {
            newErrors[field.id] = error;
            isValid = false;
          } else {
            newErrors[field.id] = null;
          }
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
      const value = formValues[field.id];

      // 多选类型处理
      if (field.multiSelect && Array.isArray(value)) {
        const dataSource = getSelectDataSource(field);
        const format = field.multiValueFormat || 'array';
        let retValue: any = null;

        // 空数组转为 null
        if (value.length === 0) {
          retValue = null;
        } else if (format === 'object') {
          // 对象格式：{key: displayValue}
          const separator = field.keyValueObjectConfig?.keyValueSeparator ?? '=';
          retValue = value.reduce((acc, key) => {
            if (field.valueType === 'keyValueObject') {
              // 按 separator 拆分为 key 和 value
              const idx = key.indexOf(separator);
              if (idx !== -1) {
                const k = key.substring(0, idx);
                const v = key.substring(idx + 1);
                acc[k] = v;
              } else {
                acc[key] = dataSource?.[key] || key;
              }
            } else {
              acc[key] = dataSource?.[key] || key;
            }
            return acc;
          }, {} as Record<string, string>);
        } else {
          // 数组格式：直接返回数组
          retValue = value;
        }

        // 处理 withValues
        const withValues = getWithValues(field.id);
        if (withValues) {
          if (retValue !== null) {
            for (const [key, value] of Object.entries(withValues)) {
              if (value === '$thisValue') {
                jsonObj[key] = retValue;
              } else {
                let processedValue = value;
                let processedKey = key;

                const valuePlaceholders = value.match(/\{\{([^}]+)\}\}/g);
                if (valuePlaceholders) {
                  for (const placeholder of valuePlaceholders) {
                    const fieldPath = placeholder.slice(2, -2);
                    const fieldValue = formValues[fieldPath];
                    if (fieldValue !== undefined && fieldValue !== null) {
                      processedValue = processedValue.replace(placeholder, String(fieldValue));
                    }
                  }
                }

                const keyPlaceholders = key.match(/\{\{([^}]+)\}\}/g);
                if (keyPlaceholders) {
                  for (const placeholder of keyPlaceholders) {
                    const fieldPath = placeholder.slice(2, -2);
                    const fieldValue = formValues[fieldPath];
                    if (fieldValue !== undefined && fieldValue !== null) {
                      processedKey = processedKey.replace(placeholder, String(fieldValue));
                    }
                  }
                }

                jsonObj[processedKey] = processedValue;
              }
            }
          } else {
            for (const [key] of Object.entries(withValues)) {
              if (key in jsonObj) {
                delete jsonObj[key];
              }
            }
          }
          return;
        }

        if (field.id.includes(IGNORED_VALUE)) {
          return;
        }

        if (retValue === null && field.id.includes('[') && field.id.includes(']')) {
          return;
        }

        jsonObj[field.id] = retValue;
        return;
      }

      // 单选或其他类型处理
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

      // keyValueObject 类型转换
      if (field.valueType === 'keyValueObject') {
        const separator = field.keyValueObjectConfig?.keyValueSeparator ?? '=';
        const targetPath = field.keyValueObjectConfig?.jsonPath ?? field.id;

        if (retValue !== null && retValue !== '' && typeof retValue === 'string') {
          const idx = retValue.indexOf(separator);
          if (idx !== -1) {
            const key = retValue.substring(0, idx);
            const val = retValue.substring(idx + 1);
            jsonObj[targetPath] = { [key]: val };
          } else {
            jsonObj[targetPath] = { [retValue]: '' };
          }
        }
        return;
      }

      const withValues = getWithValues(field.id);
      if (withValues) {
        if (retValue !== null) {
          for (const [key, value] of Object.entries(withValues)) {
            // 处理 $thisValue 占位符
            if (value === '$thisValue') {
              jsonObj[key] = retValue;
            } else {
              // 替代key和value中的 {{***}}, 从formValues中获取对应的值
              let processedValue = value;
              let processedKey = key;

              // 替换 value 中的 {{xxx}} 占位符
              const valuePlaceholders = value.match(/\{\{([^}]+)\}\}/g);
              if (valuePlaceholders) {
                for (const placeholder of valuePlaceholders) {
                  const fieldPath = placeholder.slice(2, -2); // 去除 {{ 和 }}
                  const fieldValue = formValues[fieldPath];
                  if (fieldValue !== undefined && fieldValue !== null) {
                    processedValue = processedValue.replace(placeholder, String(fieldValue));
                  }
                }
              }

              // 替换 key 中的 {{xxx}} 占位符
              const keyPlaceholders = key.match(/\{\{([^}]+)\}\}/g);
              if (keyPlaceholders) {
                for (const placeholder of keyPlaceholders) {
                  const fieldPath = placeholder.slice(2, -2); // 去除 {{ 和 }}
                  const fieldValue = formValues[fieldPath];
                  if (fieldValue !== undefined && fieldValue !== null) {
                    processedKey = processedKey.replace(placeholder, String(fieldValue));
                  }
                }
              }

              jsonObj[processedKey] = processedValue;
            }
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

      if (field.id.includes(IGNORED_VALUE)) {
        return;
      }

      // 修复：如果是数组路径（如 $.spec.extraExternalSubnets[0]）且值为 null，则跳过该字段
      // 避免生成 [null] 导致 Kubernetes 验证失败
      if (retValue === null && field.id.includes('[') && field.id.includes(']')) {
        return;
      }

      jsonObj[field.id] = retValue;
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

    if (field.multiSelect && Array.isArray(value)) {
      return value.join(',');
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

  // 渲染 Select 字段（包含选项内容）
  const renderSelectContent = (field: InputFieldConfig, dataSource: Record<string, any>) => {
    return dataSource && Object.keys(dataSource).length > 0 ? (
      Object.entries(dataSource).map(([k, v], index) => (
        <MenuItem key={index} value={k}>
          {field?.getMenuItemContent ? field.getMenuItemContent(k, v) : `${k} ( ${v} )`}
        </MenuItem>
      ))
    ) : (
      <MenuItem disabled key="no-options">
        <em>{t('No options available')}</em>
      </MenuItem>
    );
  };

  // 获取 Select 的数据源
  const getSelectDataSource = (field: InputFieldConfig): Record<string, any> | null => {
    if (field.inputType === 'select') {
      const realResKey = field.dependsOn ? (formValues[field.dependsOn] as string) : field.resKey;
      return resRecord?.[realResKey] || null;
    } else if (field.inputType === 'selectFetch') {
      // 支持 dependsOn：使用依赖字段的值作为 cacheKey
      let cacheKey = field.dependsOn
        ? (formValues[field.dependsOn] as string)
        : field.resKey || field.id;
      if (field.fetchDataKey) {
        cacheKey += field.fetchDataKey;
      }
      return fetchedDataCache[cacheKey] || null;
    }
    return null;
  };

  // 渲染 Select 控件
  const renderSelectField = (field: InputFieldConfig) => {
    const dataSource = getSelectDataSource(field);

    console.log('FetchDataProvider dataSource ', dataSource, fetchedDataCache);

    // 多选渲染
    if (field.multiSelect) {
      const selectedValues = (formValues[field.id] as string[]) || [];
      const options = Object.keys(dataSource || {});

      return (
        <FormControl
          sx={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'flex-start',
            width: field.inputWidth || '80%',
            '& .MuiInputBase-root': {
              marginLeft: 2,
            },
          }}
        >
          <InputLabel
            shrink
            sx={{
              position: 'static',
              transform: 'none',
              marginRight: 2,
              flexShrink: 0,
              minWidth: 120,
            }}
          >
            {field.label}
            {field.required && <span style={{ color: 'red' }}> *</span>}
          </InputLabel>
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
            {errors[field.id] && touched[field.id] && (
              <FormHelperText error sx={{ ml: 0 }}>
                {errors[field.id]}
              </FormHelperText>
            )}
            <Autocomplete
              multiple
              disableCloseOnSelect
              limitTags={3}
              size="small"
              options={options}
              value={selectedValues}
              onChange={(_event, newValue) => {
                const max = field.maxSelectCount || 5;
                if (newValue.length > max) {
                  setErrors(prev => ({
                    ...prev,
                    [field.id]: `最多选择 ${max} 项`,
                  }));
                  return;
                }
                setFormValues(prev => ({
                  ...prev,
                  [field.id]: newValue,
                }));
                canSubmit?.(false);
              }}
              onBlur={handleBlur(field.id)}
              getOptionLabel={option => {
                const displayValue = dataSource?.[option];
                return field?.getMenuItemContent
                  ? field.getMenuItemContent(option, displayValue)
                  : displayValue
                  ? `${option} (${displayValue})`
                  : option;
              }}
              renderTags={(tagValue, getTagProps) =>
                tagValue.map((option, index) => {
                  const displayValue = dataSource?.[option];
                  // const label = displayValue ? `${option} (${displayValue})` : option;
                  const label = field?.getMenuItemContent
                    ? field.getMenuItemContent(option, displayValue)
                    : displayValue
                    ? `${option} (${displayValue})`
                    : option;
                  return (
                    <Chip key={option} label={label} {...getTagProps({ index })} size="small" />
                  );
                })
              }
              renderOption={(props, option, { selected }) => {
                const displayValue = dataSource?.[option];
                const label = field?.getMenuItemContent
                  ? field.getMenuItemContent(option, displayValue)
                  : displayValue
                  ? `${option} (${displayValue})`
                  : option;
                return (
                  <li {...props}>
                    <Checkbox
                      icon={<div />}
                      checkedIcon={<div />}
                      style={{ marginRight: 8 }}
                      checked={selected}
                    />
                    {label}
                  </li>
                );
              }}
              renderInput={params => (
                <TextField
                  {...params}
                  placeholder={selectedValues.length === 0 ? field.placeholder || '请选择' : ''}
                  error={!!errors[field.id] && touched[field.id]}
                  helperText={field.helperText}
                />
              )}
              disabled={isFieldDisabledByMutualExclusion(field.id)}
              sx={{ minWidth: 300 }}
            />
          </Box>
        </FormControl>
      );
    }

    // 单选渲染
    return (
      <FormControl
        sx={{
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          width: field.inputWidth || '80%',
          '& .MuiInputBase-root': {
            marginLeft: 2,
          },
        }}
      >
        <InputLabel
          shrink
          htmlFor={`select-${field.id}`}
          sx={{
            position: 'static',
            transform: 'none',
            marginRight: 2,
            flexShrink: 0,
            minWidth: 120,
          }}
        >
          {field.label}
          {field.required && <span style={{ color: 'red' }}> *</span>}
        </InputLabel>
        <Select
          value={getDisplayValue(field)}
          onChange={handleSelectChange(field.id)}
          onBlur={handleBlur(field.id)}
          required={field.required}
          error={!!errors[field.id] && touched[field.id]}
          disabled={isFieldDisabledByMutualExclusion(field.id)}
          size="small"
          inputProps={{
            name: field.id,
            id: `select-${field.id}`,
          }}
          sx={{ flex: 1 }}
        >
          {renderSelectContent(field, dataSource || {})}
        </Select>
      </FormControl>
    );
  };

  return (
    <BoxWithScroll
      sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'auto' }}
    >
      <Box sx={{ flex: '0 0 auto', p: 3 }}>
        <Grid container spacing={3}>
          {fields.map(field => (
            <Grid
              item
              xs={field.gridXs ?? 12}
              sm={field.gridSm}
              md={field.gridMd ?? 12}
              lg={field.gridLg}
              xl={field.gridXl}
              key={field.id}
              hidden={field?.hidden || false}
            >
              {field.inputType === 'select' ? (
                renderSelectField(field)
              ) : field.inputType === 'selectFetch' && field.FetchDataProvider ? (
                field.dependsOn ? (
                  // 级联场景：使用 key 确保依赖字段变化时重新渲染 Provider  handleSetFetchedData
                  <field.FetchDataProvider
                    key={String(formValues[field.dependsOn])}
                    setResRecord={setFetchedDataCache}
                    dependValue={String(formValues[field.dependsOn])}
                  >
                    {renderSelectField(field)}
                  </field.FetchDataProvider>
                ) : (
                  // 非级联场景：渲染 Provider，只获取一次数据
                  <field.FetchDataProvider setResRecord={setFetchedDataCache}>
                    {renderSelectField(field)}
                  </field.FetchDataProvider>
                )
              ) : (
                <FormControl
                  variant="outlined"
                  sx={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    width: field.inputWidth || '80%',
                    '& .MuiInputBase-root': {
                      marginLeft: 2,
                    },
                  }}
                >
                  <InputLabel
                    shrink
                    htmlFor={`input-${field.id}`}
                    sx={{
                      position: 'static',
                      transform: 'none',
                      marginRight: 2,
                      flexShrink: 0,
                      minWidth: 120,
                    }}
                  >
                    {field.label}
                    {field.required && <span style={{ color: 'red' }}> *</span>}
                  </InputLabel>
                  <OutlinedInput
                    id={`input-${field.id}`}
                    value={field.disabled ? getDisplayValue(field) : formValues[field.id]}
                    onChange={handleChange(field)}
                    onBlur={handleBlur(field.id)}
                    type={field.type || 'text'}
                    disabled={
                      field?.disabled || false || isFieldDisabledByMutualExclusion(field.id)
                    }
                    error={!!errors[field.id] && touched[field.id]}
                    placeholder={field.placeholder}
                    multiline={field.multiline}
                    rows={field.rows}
                    size="small"
                    sx={{ flex: 1 }}
                  />
                  {errors[field.id] && touched[field.id] && (
                    <FormHelperText error sx={{ marginLeft: 2 }}>
                      {errors[field.id]}
                    </FormHelperText>
                  )}
                </FormControl>
              )}
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* 验证状态提示 */}
      {hasTouched && (
        <Box sx={{ flex: 0, mb: 2, px: 3 }}>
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
            flex: '0 0 auto',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 200,
            px: 3,
            pb: 3,
          }}
        >
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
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
