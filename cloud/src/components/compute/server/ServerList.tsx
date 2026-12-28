// 云资源管理插件 - Cloud Server 列表组件 (使用 Headlamp K8s 封装)

import React, { useState, useCallback } from 'react';
import { Modal, message } from 'antd';
import { ResourceListProvider, useResourceOperations, CLOUD_INSTANCE_CRD_NAME } from '../../../hooks/useK8sResource';
import { LABELS, ANNOTATIONS } from '../../../constants';

// Server 列表视图组件
const ServerListView: React.FC<{
  items: any[] | null;
  CRClass: any;
  refresh: () => void;
}> = ({ items, CRClass, refresh }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingServer, setEditingServer] = useState<any | null>(null);

  const { create, remove } = useResourceOperations(CRClass);

  const handleCreate = useCallback(() => {
    setEditingServer(null);
    setIsModalVisible(true);
  }, []);

  const handleEdit = useCallback((server: any) => {
    setEditingServer(server);
    setIsModalVisible(true);
  }, []);

  const handleDelete = useCallback((server: any) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除云服务器 "${server.metadata.annotations?.[ANNOTATIONS.RESOURCE_NAME] || server.metadata.name}" 吗？`,
      onOk: async () => {
        try {
          await remove(server.metadata.name, server.metadata.namespace);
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
      const serverData = {
        apiVersion: 'kubeovn.io/v1',
        kind: 'CloudInstance',
        metadata: {
          name: values.name as string,
          annotations: {
            [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
            [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
          },
          labels: {
            [LABELS.RESOURCE_TYPE]: 'cloud-instance',
          },
        },
        spec: {
          image: values.image as string,
          flavor: values.flavor as string,
          vpc: values.vpc as string,
          subnet: values.subnet as string,
        },
      };

      if (editingServer) {
        const updatedServer = {
          ...editingServer,
          metadata: {
            ...editingServer.metadata,
            annotations: {
              ...editingServer.metadata.annotations,
              [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
              [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
            },
          },
          spec: {
            ...editingServer.spec,
            image: values.image as string,
            flavor: values.flavor as string,
            vpc: values.vpc as string,
            subnet: values.subnet as string,
          },
        };
        const obj = new CRClass(updatedServer);
        await obj.save();
        message.success('更新成功');
      } else {
        await create(serverData);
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
      title: '镜像',
      key: 'image',
      render: (item: any) => item.spec?.image || '-',
    },
    {
      title: '规格',
      key: 'flavor',
      render: (item: any) => item.spec?.flavor || '-',
    },
    {
      title: 'VPC',
      key: 'vpc',
      render: (item: any) => item.spec?.vpc || '-',
    },
    {
      title: '子网',
      key: 'subnet',
      render: (item: any) => item.spec?.subnet || '-',
    },
    {
      title: '状态',
      key: 'status',
      render: (item: any) => item.status?.phase || 'Pending',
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
      React.createElement('button', { onClick: handleCreate }, '创建云服务器'),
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
      title: editingServer ? '编辑云服务器' : '创建云服务器',
      visible: isModalVisible,
      onCancel: () => setIsModalVisible(false),
      footer: null,
    },
      React.createElement(ServerForm, {
        initialValues: editingServer,
        onSubmit: handleSubmit,
        onCancel: () => setIsModalVisible(false),
      })
    )
  );
};

// Server 表单组件
const ServerForm: React.FC<{
  initialValues: any | null;
  onSubmit: (values: Record<string, unknown>) => void;
  onCancel: () => void;
}> = ({ initialValues, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<Record<string, unknown>>({
    name: initialValues?.metadata?.name || '',
    resName: initialValues?.metadata?.annotations?.[ANNOTATIONS.RESOURCE_NAME] || '',
    resDesc: initialValues?.metadata?.annotations?.[ANNOTATIONS.RESOURCE_DESC] || '',
    image: initialValues?.spec?.image || '',
    flavor: initialValues?.spec?.flavor || '',
    vpc: initialValues?.spec?.vpc || '',
    subnet: initialValues?.spec?.subnet || '',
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
        placeholder: 'server-xxxxxxxxx',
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
      React.createElement('label', { style: labelStyle }, '镜像'),
      React.createElement('input', {
        style: inputStyle,
        value: formData.image as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('image', e.target.value),
        placeholder: '例如: ubuntu-20.04',
        required: true,
      })
    ),
    React.createElement('div', null,
      React.createElement('label', { style: labelStyle }, '规格'),
      React.createElement('input', {
        style: inputStyle,
        value: formData.flavor as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('flavor', e.target.value),
        placeholder: '例如: 2C4G',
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
      React.createElement('label', { style: labelStyle }, '所属子网'),
      React.createElement('input', {
        style: inputStyle,
        value: formData.subnet as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('subnet', e.target.value),
        placeholder: 'subnet-xxxxxxxxx',
        required: true,
      })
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

// Server 列表组件
export const ServerList: React.FC = () => {
  const labelSelector = `${LABELS.RESOURCE_TYPE}=cloud-instance`;

  const renderContent = (items: any[] | null, CRClass: any, errors: Error | null) => {
    if (errors) {
      return React.createElement('div', null, '加载失败: ' + errors.message);
    }

    const refresh = () => {
      window.location.reload();
    };

    return React.createElement(ServerListView, { items, CRClass, refresh });
  };

  return React.createElement(ResourceListProvider, {
    crdName: CLOUD_INSTANCE_CRD_NAME,
    labelSelector: labelSelector,
    children: renderContent,
  });
};

export default ServerList;
