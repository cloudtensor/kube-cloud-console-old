// 云资源管理插件 - VPC 表单组件

import React from 'react';
import { Form, Input, Switch, Button, Space, Row, Col } from 'antd';
import { VPC } from '../../../types';
import { ANNOTATIONS } from '../../../constants';
import { generateResourceId, validateCIDR } from '../../../utils/helpers';

interface VPCFormProps {
  initialValues?: VPC | null;
  onSubmit: (values: Record<string, unknown>) => void;
  onCancel: () => void;
}

export const VPCForm: React.FC<VPCFormProps> = ({ initialValues, onSubmit, onCancel }) => {
  const [form] = Form.useForm();

  const isEditing = !!initialValues;

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      onSubmit(values);
    } catch (error) {
      console.error('Form validation failed:', error);
    }
  };

  const initialFormValues = initialValues
    ? {
        name: initialValues.metadata.name,
        resName: initialValues.metadata.annotations?.[ANNOTATIONS.RESOURCE_NAME],
        resDesc: initialValues.metadata.annotations?.[ANNOTATIONS.RESOURCE_DESC],
        cidr: initialValues.metadata.annotations?.[ANNOTATIONS.VPC_NETWORK_CIDRS],
        enableExternal: initialValues.spec?.enableExternal ?? false,
      }
    : {
        name: generateResourceId('VPC'),
        enableExternal: false,
      };

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={initialFormValues}
      onFinish={handleSubmit}
    >
      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="name"
            label="资源 ID"
            rules={[{ required: true, message: '请输入资源 ID' }]}
          >
            <Input disabled={isEditing} placeholder="vpc-xxxxxxxxx" />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="resName"
            label="资源名称"
            rules={[{ required: true, message: '请输入资源名称' }]}
          >
            <Input placeholder="请输入资源名称" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={24}>
          <Form.Item
            name="cidr"
            label="VPC 网段"
            rules={[
              { required: true, message: '请输入 VPC 网段' },
              {
                validator: (_, value) => {
                  if (!value || validateCIDR(value)) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('CIDR 格式不正确'));
                },
              },
            ]}
          >
            <Input placeholder="例如: 192.168.0.0/16" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={24}>
          <Form.Item
            name="resDesc"
            label="资源描述"
          >
            <Input.TextArea rows={3} placeholder="请输入资源描述（可选）" />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={24}>
          <Form.Item
            name="enableExternal"
            valuePropName="checked"
          >
            <Switch checkedChildren="开启" unCheckedChildren="关闭" />
            <span style={{ marginLeft: 8 }}>启用外网访问</span>
          </Form.Item>
        </Col>
      </Row>

      <Form.Item>
        <Space>
          <Button type="primary" htmlType="submit">
            {isEditing ? '更新' : '创建'}
          </Button>
          <Button onClick={onCancel}>取消</Button>
        </Space>
      </Form.Item>
    </Form>
  );
};

export default VPCForm;
