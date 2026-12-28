import { Alert, Box, Button, Grid, Paper, TextField, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import React, { useCallback, useEffect, useState } from 'react';
import { mergeJsonFromPaths } from './jsonHelp';
// SaveIcon ErrorOutlineIcon CheckCircleIcon
// import { Save, ErrorOutline, CheckCircle } from '@mui/icons-material';

// 常用用用的验证规则
const validationRules = {
  required: (value: string) => ({
    isValid: value.trim().length > 0,
    message: '此字段为必填项',
  }),
  email: (value: string) => ({
    isValid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    message: '请输入有效的邮箱地址',
  }),
  number: (value: string) => ({
    isValid: !isNaN(Number(value)),
    message: '请输入有效的数字',
  }),
  minLength: (min: number) => (value: string) => ({
    isValid: value.length >= min,
    message: `至少需要${min}个字符`,
  }),
  maxLength: (max: number) => (value: string) => ({
    isValid: value.length <= max,
    message: `最多只能输入${max}个字符`,
  }),
};

// 输入字段配置接口
interface InputFieldConfig {
  id: string;
  label: string;
  type?: 'text' | 'number' | 'email' | 'password';
  required?: boolean;
  defaultValue?: string;
  defaultValuePrefix?: string;
  validation?: (value: string) => { isValid: boolean; message?: string };
  placeholder?: string;
  helperText?: string;
  rows?: number; // 多行文本
  multiline?: boolean;
}

// name vpc-name description  vpc-net
export const vpcFields: InputFieldConfig[] = [
  // name
  {
    id: '$.metadata.name',
    label: 'ovnName',
    required: true,
    defaultValue: '',
    defaultValuePrefix: 'vpc-',
    validation: value => {
      const minLength = validationRules.minLength(10)(value);
      if (!minLength.isValid) return minLength;

      const maxLength = validationRules.maxLength(20)(value);
      if (!maxLength.isValid) return maxLength;

      return { isValid: /^[a-zA-Z0-9-]+$/.test(value), message: '只能包含字母、数字和中划线' };
    },
    helperText: '10-20个字符，只能包含字母、数字和中划线',
  },
  {
    id: '$.metadata.annotations.ovn-vpc-name',
    label: 'vpc-name',
    required: false,
    defaultValue: '',
    validation: value => {
      const minLength = validationRules.minLength(3)(value);
      if (!minLength.isValid) return minLength;

      const maxLength = validationRules.maxLength(20)(value);
      if (!maxLength.isValid) return maxLength;

      return { isValid: true };
    },
    helperText: '3-20个字符，只能包含字母、数字和中划线',
  },
  {
    id: '$.metadata.annotations.ovn-vpc-net',
    label: 'vpc-net',
    required: false,
    defaultValue: '192.168.0.0/16',
    type: 'text',
    validation: value => {
      // 验证是否为合规的网段地址的string格式
      const isValid = /^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(value);
      return {
        isValid,
        message: isValid ? undefined : '请输入有效的网段地址格式 (例如: 192.168.1.0/24)',
      };
    },
  },
  {
    id: '$.metadata.annotations.description',
    label: 'description',
    required: false,
    defaultValue: '',
    type: 'text',
    multiline: true,
    rows: 3,
    validation: value => {
      const maxLength = validationRules.maxLength(500)(value);
      if (!maxLength.isValid) return maxLength;
      return { isValid: true };
    },
  },
];

// 错误状态接口   string: string or null
interface ValidationError {
  [key: string]: string | null;
}

// JSON字符串的预览组件
const JsonPreview = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2), // 组件内边距
  marginTop: theme.spacing(2), // 组件外边距
  backgroundColor: theme.palette.grey[50], // 背景颜色
  fontFamily: 'monospace', // 字体
  whiteSpace: 'pre-wrap', // 换行
  wordBreak: 'break-all', // 断行
  maxHeight: 200, // 最大高度
  overflow: 'auto', // 超出部分滚动
}));

interface JsonInputFormProps {
  fields?: InputFieldConfig[]; // 输入字段配置
  onChange?: (value: string | undefined) => void;
  onSubmit?: (jsonData: string) => Promise<void> | void;
  onValidationChange?: (isValid: boolean) => void;
  initialData?: Record<string, string>;
  showPreview?: boolean;
  autoSave?: boolean;
  saveDelay?: number;
}

const JsonInputForm: React.FC<JsonInputFormProps> = ({
  fields,
  onChange,
  onSubmit,
  onValidationChange,
  initialData = {},
  showPreview = true,
  autoSave = false,
  saveDelay = 1000,
}) => {
  // 初始化表单值  {} as Record<string, string>) 是 acc 的初始值
  const initialValues = fields.reduce((acc, field) => {
    acc[field.id] = initialData[field.id] || field.defaultValue || '';
    return acc;
  }, {} as Record<string, string>);

  const [formValues, setFormValues] = useState<Record<string, string>>(initialValues);
  const [errors, setErrors] = useState<ValidationError>({});
  // 是否输入过，用于控制错误提示显示
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSaved, setLastSaved] = useState<string>('');

  // 实时验证单个字段
  const validateField = useCallback(
    (fieldId: string, value: string): string | null => {
      const field = fields.find(f => f.id === fieldId);
      if (!field) return null;

      // 必填验证
      if (field.required && (!value || value.trim().length === 0)) {
        return validationRules.required('').message!;
      }

      // 如果有自定义验证规则
      if (field.validation) {
        const result = field.validation(value);
        if (!result.isValid) {
          return result.message || '输入无效';
        }
      }

      return null;
    },
    [fields]
  );

  // 整体表单验证， 显示验证是否通过
  const validateForm = useCallback(
    (values: Record<string, string>): boolean => {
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

  // 输入框变化处理
  const handleChange =
    (fieldId: string) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;

      setFormValues(prev => ({
        ...prev,
        [fieldId]: value,
      }));

      // 即时验证
      if (touched[fieldId]) {
        const error = validateField(fieldId, value);
        setErrors(prev => ({
          ...prev,
          [fieldId]: error,
        }));
      }

      onChange?.(assembleJsonData());
    };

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
    const jsonObj: Record<string, any> = {
      '$.apiVersion': 'kubeovn.io/v1',
      '$.kind': 'Vpc',
    };

    fields.forEach(field => {
      const value = formValues[field.id];

      // 转换数据类型
      if (field.type === 'number') {
        jsonObj[field.id] = value === '' ? null : Number(value);
      } else if (value === '') {
        jsonObj[field.id] = null;
      } else {
        jsonObj[field.id] = value;
      }
    });

    const jsonList: Array<{ jsonpath: string; value: any }> = [];
    for (const key in jsonObj) {
      if (jsonObj.hasOwnProperty(key)) {
        jsonList.push({ jsonpath: key, value: jsonObj[key] });
      }
    }

    // return JSON.stringify(jsonObj, null, 2);
    const retObj = mergeJsonFromPaths(jsonList);
    // ret 转化为string
    const ret = JSON.stringify(retObj, null, 2);
    console.log('mergeJsonFromPaths', ret);

    return ret;
  }, [formValues, fields]);

  // 提交表单
  const handleSubmit = async () => {
    // 标记所有字段为已触摸
    const allTouched = fields.reduce((acc, field) => {
      acc[field.id] = true;
      return acc;
    }, {} as Record<string, boolean>);

    setTouched(allTouched);

    // 验证表单
    if (!validateForm(formValues)) {
      return;
    }

    const jsonData = assembleJsonData();

    try {
      setIsSubmitting(true);
      await onSubmit?.(jsonData);
      setLastSaved(new Date().toLocaleTimeString());
    } catch (error) {
      console.error('提交失败:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 自动保存效果
  useEffect(() => {
    if (!autoSave) return;

    const timer = setTimeout(() => {
      if (validateForm(formValues)) {
        const jsonData = assembleJsonData();
        onSubmit?.(jsonData);
        setLastSaved(new Date().toLocaleTimeString());
      }
    }, saveDelay);

    return () => clearTimeout(timer);
  }, [formValues, autoSave, saveDelay, validateForm, assembleJsonData, onSubmit]);

  // 初始验证
  useEffect(() => {
    validateForm(formValues);
  }, []);

  const jsonData = assembleJsonData();
  // onChange?.(jsonData);
  const isFormValid = Object.values(errors).every(error => error === null);
  const hasTouched = Object.values(touched).some(t => t);

  return (
    <Box sx={{ p: 3 }}>
      <Grid container spacing={3}>
        {fields.map(field => (
          <Grid item xs={12} md={6} key={field.id}>
            <TextField
              fullWidth
              label={field.label}
              value={formValues[field.id] || ''}
              onChange={handleChange(field.id)}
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
          </Grid>
        ))}
      </Grid>

      {/* 验证状态提示 */}
      {hasTouched && (
        <Box sx={{ mt: 2 }}>
          {isFormValid ? (
            <Alert severity="success">所有输入都有效</Alert>
          ) : (
            <Alert severity="error">请修正表单中的错误</Alert>
          )}
        </Box>
      )}

      {/* JSON预览 */}
      {showPreview && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="subtitle2" gutterBottom>
            JSON预览:
          </Typography>
          <JsonPreview elevation={0}>{jsonData}</JsonPreview>
        </Box>
      )}

      {/* 提交按钮 */}
      <Box sx={{ mt: 3, display: 'flex', gap: 2, alignItems: 'center' }}>
        <Button variant="contained" onClick={handleSubmit} disabled={isSubmitting || !isFormValid}>
          {isSubmitting ? '提交中...' : '提交表单'}
        </Button>

        {lastSaved && (
          <Typography variant="caption" color="text.secondary">
            最后保存: {lastSaved}
          </Typography>
        )}
      </Box>

      {/* 调试信息（开发时使用） */}
      {process.env.NODE_ENV === 'development' && (
        <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
          <Typography variant="caption" component="div">
            调试信息:
            <div>表单有效: {isFormValid ? '是' : '否'}</div>
            <div>错误: {JSON.stringify(errors)}</div>
          </Typography>
        </Box>
      )}
    </Box>
  );
};

// 使用示例
const ExampleUsage: React.FC = () => {
  const handleSubmit = async (jsonData: string) => {
    try {
      // 这里调用你的API
      const response = await fetch('/api/endpoint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonData,
      });

      if (!response.ok) {
        throw new Error('请求失败');
      }

      console.log('数据已保存:', jsonData);
    } catch (error) {
      console.error('保存失败:', error);
      throw error;
    }
  };

  const customFields: InputFieldConfig[] = [
    {
      id: 'productName',
      label: '产品名称',
      required: true,
      validation: validationRules.minLength(2),
    },
    {
      id: 'price',
      label: '价格',
      type: 'number',
      validation: value => ({
        isValid: Number(value) > 0,
        message: '价格必须大于0',
      }),
    },
    {
      id: 'category',
      label: '分类',
      placeholder: '输入产品分类',
    },
  ];

  return (
    <div>
      <Typography variant="h5" gutterBottom>
        产品信息表单
      </Typography>

      <JsonInputForm
        fields={customFields}
        onSubmit={handleSubmit}
        onValidationChange={isValid => {
          console.log('表单验证状态:', isValid);
        }}
        showPreview
        autoSave={false}
        initialData={{ productName: '默认产品' }}
      />
    </div>
  );
};

export function ovnTest() {
  console.log('007');
  return (
    <div>
      <JsonInputForm fields={vpcFields} />
    </div>
  );
}

export default JsonInputForm;
export { validationRules, type InputFieldConfig };
