// 云资源管理插件 - EIP 列表组件 (使用 Headlamp K8s 封装)

import React, { useState, useCallback } from 'react';
import { Modal, message } from 'antd';
import { ResourceListProvider, useResourceOperations, EIP_CRD_NAME } from '../../../hooks/useK8sResource';
import { RESOURCE_TYPES, LABELS, ANNOTATIONS } from '../../../constants';

// EIP 列表视图组件
const EIPListView: React.FC<{
  items: any[] | null;
  CRClass: any;
  refresh: () => void;
}> = ({ items, CRClass, refresh }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingEIP, setEditingEIP] = useState<any | null>(null);

  const { create, remove } = useResourceOperations(CRClass);

  const handleCreate = useCallback(() => {
    setEditingEIP(null);
    setIsModalVisible(true);
  }, []);

  const handleEdit = useCallback((eip: any) => {
    setEditingEIP(eip);
    setIsModalVisible(true);
  }, []);

  const handleDelete = useCallback((eip: any) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除公网 IP "${eip.metadata.annotations?.[ANNOTATIONS.RESOURCE_NAME] || eip.metadata.name}" 吗？`,
      onOk: async () => {
        try {
          await remove(eip.metadata.name, eip.metadata.namespace);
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
      const eipData = {
        apiVersion: 'kubeovn.io/v1',
        kind: 'OvnEip',
        metadata: {
          name: values.name as string,
          annotations: {
            [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
            [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
          },
          labels: {
            [LABELS.RESOURCE_TYPE]: RESOURCE_TYPES.EIP,
          },
        },
        spec: {
          type: values.type as string || 'nat',
          v4Ip: values.v4Ip as string,
        },
      };

      if (editingEIP) {
        const updatedEIP = {
          ...editingEIP,
          metadata: {
            ...editingEIP.metadata,
            annotations: {
              ...editingEIP.metadata.annotations,
              [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
              [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
            },
          },
          spec: {
            ...editingEIP.spec,
            type: values.type as string || 'nat',
            v4Ip: values.v4Ip as string,
          },
        };
        const obj = new CRClass(updatedEIP);
        await obj.save();
        message.success('更新成功');
      } else {
        await create(eipData);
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
      title: 'IP 地址',
      key: 'v4Ip',
      render: (item: any) => item.spec?.v4Ip || item.status?.v4Ip || '-',
    },
    {
      title: '类型',
      key: 'type',
      render: (item: any) => item.spec?.type || 'nat',
    },
    {
      title: '状态',
      key: 'status',
      render: (item: any) => item.status?.ready ? '就绪' : '未就绪',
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
      React.createElement('button', { onClick: handleCreate }, '创建公网 IP'),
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
      title: editingEIP ? '编辑公网 IP' : '创建公网 IP',
      visible: isModalVisible,
      onCancel: () => setIsModalVisible(false),
      footer: null,
    },
      React.createElement(EIPForm, {
        initialValues: editingEIP,
        onSubmit: handleSubmit,
        onCancel: () => setIsModalVisible(false),
      })
    )
  );
};

// EIP 表单组件
const EIPForm: React.FC<{
  initialValues: any | null;
  onSubmit: (values: Record<string, unknown>) => void;
  onCancel: () => void;
}> = ({ initialValues, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<Record<string, unknown>>({
    name: initialValues?.metadata?.name || '',
    resName: initialValues?.metadata?.annotations?.[ANNOTATIONS.RESOURCE_NAME] || '',
    resDesc: initialValues?.metadata?.annotations?.[ANNOTATIONS.RESOURCE_DESC] || '',
    type: initialValues?.spec?.type || 'nat',
    v4Ip: initialValues?.spec?.v4Ip || '',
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
        placeholder: 'eip-xxxxxxxxx',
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
      React.createElement('label', { style: labelStyle }, 'IP 地址'),
      React.createElement('input', {
        style: inputStyle,
        value: formData.v4Ip as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('v4Ip', e.target.value),
        placeholder: '例如: 192.168.1.100',
      })
    ),
    React.createElement('div', null,
      React.createElement('label', { style: labelStyle }, '类型'),
      React.createElement('select', {
        style: inputStyle,
        value: formData.type as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('type', e.target.value),
      },
        React.createElement('option', { value: 'nat' }, 'NAT'),
        React.createElement('option', { value: 'lb' }, 'Load Balancer'),
        React.createElement('option', { value: 'lrp' }, 'Logical Router Port')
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

// EIP 列表组件
export const EIPList: React.FC = () => {
  const labelSelector = `${LABELS.RESOURCE_TYPE}=${RESOURCE_TYPES.EIP}`;

  const renderContent = (items: any[] | null, CRClass: any, errors: Error | null) => {
    if (errors) {
      return React.createElement('div', null, '加载失败: ' + errors.message);
    }

    const refresh = () => {
      window.location.reload();
    };

    return React.createElement(EIPListView, { items, CRClass, refresh });
  };

  return React.createElement(ResourceListProvider, {
    crdName: EIP_CRD_NAME,
    labelSelector: labelSelector,
    children: renderContent,
  });
};

export default EIPList;
