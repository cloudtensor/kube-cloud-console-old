// 云资源管理插件 - 通用表单组件

import React from 'react';
import {
  Form as AntForm,
  Input,
  InputNumber,
  Select,
  Switch,
  Button,
  Space,
  Row,
  Col,
  Tooltip,
} from 'antd';
import { QuestionCircleOutlined } from '@ant-design/icons';
import { FormField } from '../../../types';

interface FormProps {
  fields: FormField[];
  values: Record<string, unknown>;
  errors: Record<string, string>;
  onChange: (fieldId: string, value: unknown) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  loading?: boolean;
  submitText?: string;
  cancelText?: string;
}

export const Form: React.FC<FormProps> = ({
  fields,
  values,
  errors,
  onChange,
  onSubmit,
  onCancel,
  loading = false,
  submitText = '提交',
  cancelText = '取消',
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <AntForm layout="vertical" onSubmitCapture={handleSubmit}>
      <Row gutter={16}>
        {fields.map(field => (
          <Col span={field.type === 'textarea' ? 24 : 12} key={field.id}>
            <FormItem
              field={field}
              value={values[field.id]}
              error={errors[field.id]}
              onChange={value => onChange(field.id, value)}
            />
          </Col>
        ))}
      </Row>
      
      <Space style={{ marginTop: 24 }}>
        <Button type="primary" htmlType="submit" loading={loading}>
          {submitText}
        </Button>
        {onCancel && (
          <Button onClick={onCancel}>
            {cancelText}
          </Button>
        )}
      </Space>
    </AntForm>
  );
};

interface FormItemProps {
  field: FormField;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
}

const FormItem: React.FC<FormItemProps> = ({ field, value, error, onChange }) => {
  const label = (
    <Space>
      {field.label}
      {field.description && (
        <Tooltip title={field.description}>
          <QuestionCircleOutlined style={{ color: '#999' }} />
        </Tooltip>
      )}
    </Space>
  );

  const renderInput = () => {
    switch (field.type) {
      case 'text':
        return (
          <Input
            value={value as string}
            onChange={e => onChange(e.target.value)}
            placeholder={field.placeholder}
            disabled={field.disabled}
          />
        );

      case 'textarea':
        return (
          <Input.TextArea
            value={value as string}
            onChange={e => onChange(e.target.value)}
            placeholder={field.placeholder}
            disabled={field.disabled}
            rows={4}
          />
        );

      case 'number':
        return (
          <InputNumber
            value={value as number}
            onChange={val => onChange(val)}
            placeholder={field.placeholder}
            disabled={field.disabled}
            style={{ width: '100%' }}
          />
        );

      case 'boolean':
        return (
          <Switch
            checked={value as boolean}
            onChange={checked => onChange(checked)}
            disabled={field.disabled}
          />
        );

      case 'select':
        return (
          <Select
            value={value as string}
            onChange={val => onChange(val)}
            placeholder={field.placeholder}
            disabled={field.disabled}
            options={field.options}
            style={{ width: '100%' }}
          />
        );

      case 'multiSelect':
        return (
          <Select
            mode="multiple"
            value={value as string[]}
            onChange={val => onChange(val)}
            placeholder={field.placeholder}
            disabled={field.disabled}
            options={field.options}
            style={{ width: '100%' }}
          />
        );

      default:
        return (
          <Input
            value={value as string}
            onChange={e => onChange(e.target.value)}
            placeholder={field.placeholder}
            disabled={field.disabled}
          />
        );
    }
  };

  return (
    <AntForm.Item
      label={label}
      validateStatus={error ? 'error' : undefined}
      help={error}
      required={field.required}
    >
      {renderInput()}
    </AntForm.Item>
  );
};

export default Form;
