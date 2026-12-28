// 云资源管理插件 - Subnet 列表组件 (使用 Headlamp K8s 封装)

import React, { useState, useCallback } from 'react';
import { Modal, message } from 'antd';
import { ResourceListProvider, useResourceOperations, SUBNET_CRD_NAME } from '../../../hooks/useK8sResource';
import { RESOURCE_TYPES, LABELS, ANNOTATIONS } from '../../../constants';

// Subnet 列表视图组件
const SubnetListView: React.FC<{
  items: any[] | null;
  CRClass: any;
  refresh: () => void;
}> = ({ items, CRClass, refresh }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingSubnet, setEditingSubnet] = useState<any | null>(null);

  const { create, remove } = useResourceOperations(CRClass);

  const handleCreate = useCallback(() => {
    setEditingSubnet(null);
    setIsModalVisible(true);
  }, []);

  const handleEdit = useCallback((subnet: any) => {
    setEditingSubnet(subnet);
    setIsModalVisible(true);
  }, []);

  const handleDelete = useCallback((subnet: any) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除私有网络 "${subnet.metadata.annotations?.[ANNOTATIONS.RESOURCE_NAME] || subnet.metadata.name}" 吗？`,
      onOk: async () => {
        try {
          await remove(subnet.metadata.name, subnet.metadata.namespace);
          message.success('删除成功');
          refresh();
        } catch (err) {
          message.error('删除失败: ' + (err as Error).message);
        }
      },
    });
  }, [remove, refresh]);

  const handleSubmit = async (values: Record<string, unknown>) => {
    try {
      const subnetData = {
        apiVersion: 'kubeovn.io/v1',
        kind: 'Subnet',
        metadata: {
          name: values.name as string,
          annotations: {
            [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
            [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
          },
          labels: {
            [LABELS.RESOURCE_TYPE]: RESOURCE_TYPES.SUBNET,
          },
        },
        spec: {
          cidrBlock: values.cidrBlock as string,
          gateway: values.gateway as string,
          vpc: values.vpc as string,
          protocol: values.protocol as string || 'IPv4',
        },
      };

      if (editingSubnet) {
        // 更新操作
        const updatedSubnet = {
          ...editingSubnet,
          metadata: {
            ...editingSubnet.metadata,
            annotations: {
              ...editingSubnet.metadata.annotations,
              [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
              [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
            },
          },
          spec: {
            ...editingSubnet.spec,
            cidrBlock: values.cidrBlock as string,
            gateway: values.gateway as string,
            vpc: values.vpc as string,
            protocol: values.protocol as string || 'IPv4',
          },
        };
        const obj = new CRClass(updatedSubnet);
        await obj.save();
        message.success('更新成功');
      } else {
        // 创建操作
        await create(subnetData);
        message.success('创建成功');
      }
      setIsModalVisible(false);
      refresh();
    } catch (err) {
      message.error('操作失败: ' + (err as Error).message);
    }
  };

  const columns = [
    {
      title: '名称',
      key: 'name',
      render: (item: any) => item.metadata?.name,
    },
    {
      title: '显示名称',
      key: 'displayName',
      render: (item: any) => item.metadata?.annotations?.[ANNOTATIONS.RESOURCE_NAME],
    },
    {
      title: 'VPC',
      key: 'vpc',
      render: (item: any) => item.spec?.vpc || '-',
    },
    {
      title: 'CIDR',
      key: 'cidr',
      render: (item: any) => item.spec?.cidrBlock || '-',
    },
    {
      title: '网关',
      key: 'gateway',
      render: (item: any) => item.spec?.gateway || '-',
    },
    {
      title: '协议',
      key: 'protocol',
      render: (item: any) => item.spec?.protocol || 'IPv4',
    },
    {
      title: '创建时间',
      key: 'creationTimestamp',
      render: (item: any) => item.metadata?.creationTimestamp ? new Date(item.metadata.creationTimestamp).toLocaleString() : '-',
    },
    {
      title: '操作',
      key: 'action',
      render: (item: any) => {
        return React.createElement('span', null,
          React.createElement('a', { onClick: () => handleEdit(item) }, '编辑'),
          React.createElement('a', { style: { marginLeft: 8 }, onClick: () => handleDelete(item) }, '删除')
        );
      },
    },
  ];

  const tableStyle: React.CSSProperties = { width: '100%', borderCollapse: 'collapse' };
  const cellStyle: React.CSSProperties = { border: '1px solid #ddd', padding: 8, textAlign: 'left' };

  return React.createElement('div', { style: { padding: 24 } },
    React.createElement('div', { style: { marginBottom: 16 } },
      React.createElement('button', { onClick: handleCreate }, '创建私有网络'),
      React.createElement('button', { style: { marginLeft: 8 }, onClick: refresh }, '刷新')
    ),
    React.createElement('table', { style: tableStyle },
      React.createElement('thead', null,
        React.createElement('tr', null,
          columns.map(col => React.createElement('th', { key: col.key, style: cellStyle }, col.title))
        )
      ),
      React.createElement('tbody', null,
        items?.map((item, index) =>
          React.createElement('tr', { key: item.metadata?.uid || index },
            columns.map(col => React.createElement('td', { key: col.key, style: cellStyle }, col.render(item)))
          )
        )
      )
    ),
    (!items || items.length === 0) && React.createElement('div', { style: { textAlign: 'center', padding: 24 } }, '暂无数据'),
    React.createElement(Modal, {
      title: editingSubnet ? '编辑私有网络' : '创建私有网络',
      visible: isModalVisible,
      onCancel: () => setIsModalVisible(false),
      footer: null,
    },
      React.createElement(SubnetForm, {
        initialValues: editingSubnet,
        onSubmit: handleSubmit,
        onCancel: () => setIsModalVisible(false),
      })
    )
  );
};

// Subnet 表单组件
const SubnetForm: React.FC<{
  initialValues: any | null;
  onSubmit: (values: Record<string, unknown>) => void;
  onCancel: () => void;
}> = ({ initialValues, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<Record<string, unknown>>({
    name: initialValues?.metadata?.name || '',
    resName: initialValues?.metadata?.annotations?.[ANNOTATIONS.RESOURCE_NAME] || '',
    resDesc: initialValues?.metadata?.annotations?.[ANNOTATIONS.RESOURCE_DESC] || '',
    cidrBlock: initialValues?.spec?.cidrBlock || '',
    gateway: initialValues?.spec?.gateway || '',
    vpc: initialValues?.spec?.vpc || '',
    protocol: initialValues?.spec?.protocol || 'IPv4',
  });

  const handleChange = (field: string, value: unknown) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const inputStyle: React.CSSProperties = { width: '100%', padding: '8px', marginBottom: '16px', border: '1px solid #ddd', borderRadius: '4px' };
  const labelStyle: React.CSSProperties = { display: 'block', marginBottom: '8px', fontWeight: 'bold' };
  const buttonStyle: React.CSSProperties = { padding: '8px 16px', marginRight: '8px', cursor: 'pointer' };

  return React.createElement('form', { onSubmit: handleSubmit },
    React.createElement('div', null,
      React.createElement('label', { style: labelStyle }, '资源 ID'),
      React.createElement('input', {
        style: inputStyle,
        value: formData.name as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('name', e.target.value),
        placeholder: 'subnet-xxxxxxxxx',
        disabled: !!initialValues,
        required: true,
      })
    ),
    React.createElement('div', null,
      React.createElement('label', { style: labelStyle }, '资源名称'),
      React.createElement('input', {
        style: inputStyle,
        value: formData.resName as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('resName', e.target.value),
        placeholder: '请输入资源名称',
        required: true,
      })
    ),
    React.createElement('div', null,
      React.createElement('label', { style: labelStyle }, '所属 VPC'),
      React.createElement('input', {
        style: inputStyle,
        value: formData.vpc as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('vpc', e.target.value),
        placeholder: 'vpc-xxxxxxxxx',
        required: true,
      })
    ),
    React.createElement('div', null,
      React.createElement('label', { style: labelStyle }, 'CIDR 网段'),
      React.createElement('input', {
        style: inputStyle,
        value: formData.cidrBlock as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('cidrBlock', e.target.value),
        placeholder: '例如: 192.168.1.0/24',
        required: true,
      })
    ),
    React.createElement('div', null,
      React.createElement('label', { style: labelStyle }, '网关'),
      React.createElement('input', {
        style: inputStyle,
        value: formData.gateway as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('gateway', e.target.value),
        placeholder: '例如: 192.168.1.1',
        required: true,
      })
    ),
    React.createElement('div', null,
      React.createElement('label', { style: labelStyle }, '协议'),
      React.createElement('select', {
        style: inputStyle,
        value: formData.protocol as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('protocol', e.target.value),
      },
        React.createElement('option', { value: 'IPv4' }, 'IPv4'),
        React.createElement('option', { value: 'IPv6' }, 'IPv6'),
        React.createElement('option', { value: 'Dual' }, 'Dual Stack')
      )
    ),
    React.createElement('div', null,
      React.createElement('label', { style: labelStyle }, '资源描述'),
      React.createElement('textarea', {
        style: { ...inputStyle, height: '80px' },
        value: formData.resDesc as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('resDesc', e.target.value),
        placeholder: '请输入资源描述（可选）',
      })
    ),
    React.createElement('div', { style: { marginTop: '16px' } },
      React.createElement('button', { type: 'submit', style: { ...buttonStyle, backgroundColor: '#1890ff', color: 'white', border: 'none' } }, initialValues ? '更新' : '创建'),
      React.createElement('button', { type: 'button', style: buttonStyle, onClick: onCancel }, '取消')
    )
  );
};

// Subnet 列表组件
export const SubnetList: React.FC = () => {
  const labelSelector = `${LABELS.RESOURCE_TYPE}=${RESOURCE_TYPES.SUBNET}`;

  const renderContent = (items: any[] | null, CRClass: any, errors: Error | null) => {
    if (errors) {
      return React.createElement('div', null, '加载失败: ' + errors.message);
    }

    const refresh = () => {
      window.location.reload();
    };

    return React.createElement(SubnetListView, { items, CRClass, refresh });
  };

  return React.createElement(ResourceListProvider, {
    crdName: SUBNET_CRD_NAME,
    labelSelector: labelSelector,
    children: renderContent,
  });
};

export default SubnetList;
