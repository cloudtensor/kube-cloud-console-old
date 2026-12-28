// 云资源管理插件 - EIP Group 列表组件 (使用 Headlamp K8s 封装)

import React, { useState, useCallback } from 'react';
import { Modal, message } from 'antd';
import { ResourceListProvider, useResourceOperations, EIP_GROUP_CRD_NAME } from '../../../hooks/useK8sResource';
import { RESOURCE_TYPES, LABELS, ANNOTATIONS } from '../../../constants';

// EIPGroup 列表视图组件
const EIPGroupListView: React.FC<{
  items: any[] | null;
  CRClass: any;
  refresh: () => void;
}> = ({ items, CRClass, refresh }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingEIPGroup, setEditingEIPGroup] = useState<any | null>(null);

  const { create, remove } = useResourceOperations(CRClass);

  const handleCreate = useCallback(() => {
    setEditingEIPGroup(null);
    setIsModalVisible(true);
  }, []);

  const handleEdit = useCallback((eipGroup: any) => {
    setEditingEIPGroup(eipGroup);
    setIsModalVisible(true);
  }, []);

  const handleDelete = useCallback((eipGroup: any) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除 EIP 组 "${eipGroup.metadata.annotations?.[ANNOTATIONS.RESOURCE_NAME] || eipGroup.metadata.name}" 吗？`,
      onOk: async () => {
        try {
          await remove(eipGroup.metadata.name, eipGroup.metadata.namespace);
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
      const eipGroupData = {
        apiVersion: 'kubeovn.io/v1',
        kind: 'EIPGroup',
        metadata: {
          name: values.name as string,
          annotations: {
            [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
            [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
          },
          labels: {
            [LABELS.RESOURCE_TYPE]: RESOURCE_TYPES.EIP_GROUP,
          },
        },
        spec: {
          mode: values.mode as string,
          eips: values.eips as string[] || [],
        },
      };

      if (editingEIPGroup) {
        const updatedEIPGroup = {
          ...editingEIPGroup,
          metadata: {
            ...editingEIPGroup.metadata,
            annotations: {
              ...editingEIPGroup.metadata.annotations,
              [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
              [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
            },
          },
          spec: {
            ...editingEIPGroup.spec,
            mode: values.mode as string,
            eips: values.eips as string[] || [],
          },
        };
        const obj = new CRClass(updatedEIPGroup);
        await obj.save();
        message.success('更新成功');
      } else {
        await create(eipGroupData);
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
      title: '模式',
      key: 'mode',
      render: (item: any) => item.spec?.mode || '-',
    },
    {
      title: 'EIP 数量',
      key: 'eipCount',
      render: (item: any) => item.spec?.eips?.length || 0,
    },
    {
      title: '描述',
      key: 'description',
      render: (item: any) => item.metadata?.annotations?.[ANNOTATIONS.RESOURCE_DESC] || '-',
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
      React.createElement('button', { onClick: handleCreate }, '创建 EIP 组'),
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
      title: editingEIPGroup ? '编辑 EIP 组' : '创建 EIP 组',
      visible: isModalVisible,
      onCancel: () => setIsModalVisible(false),
      footer: null,
    },
      React.createElement(EIPGroupForm, {
        initialValues: editingEIPGroup,
        onSubmit: handleSubmit,
        onCancel: () => setIsModalVisible(false),
      })
    )
  );
};

// EIPGroup 表单组件
const EIPGroupForm: React.FC<{
  initialValues: any | null;
  onSubmit: (values: Record<string, unknown>) => void;
  onCancel: () => void;
}> = ({ initialValues, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<Record<string, unknown>>({
    name: initialValues?.metadata?.name || '',
    resName: initialValues?.metadata?.annotations?.[ANNOTATIONS.RESOURCE_NAME] || '',
    resDesc: initialValues?.metadata?.annotations?.[ANNOTATIONS.RESOURCE_DESC] || '',
    mode: initialValues?.spec?.mode || 'round-robin',
    eips: (initialValues?.spec?.eips || []).join('\n'),
  });

  const handleChange = (field: string, value: unknown) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const eipList = (formData.eips as string).split('\n').filter(e => e.trim());
    onSubmit({
      ...formData,
      eips: eipList,
    });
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
        placeholder: 'eipgroup-xxxxxxxxx',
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
      React.createElement('label', { style: labelStyle }, '模式'),
      React.createElement('select', {
        style: inputStyle,
        value: formData.mode as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('mode', e.target.value),
      },
        React.createElement('option', { value: 'round-robin' }, '轮询 (Round Robin)'),
        React.createElement('option', { value: 'least-connections' }, '最少连接 (Least Connections)'),
        React.createElement('option', { value: 'source-ip' }, '源 IP (Source IP)')
      )
    ),
    React.createElement('div', null,
      React.createElement('label', { style: labelStyle }, 'EIP 列表（每行一个）'),
      React.createElement('textarea', {
        style: { ...inputStyle, height: '100px' },
        value: formData.eips as string,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('eips', e.target.value),
        placeholder: '10.0.0.1\n10.0.0.2\n10.0.0.3',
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

// EIPGroup 列表组件
export const EIPGroupList: React.FC = () => {
  const labelSelector = `${LABELS.RESOURCE_TYPE}=${RESOURCE_TYPES.EIP_GROUP}`;

  const renderContent = (items: any[] | null, CRClass: any, errors: Error | null) => {
    if (errors) {
      return React.createElement('div', null, '加载失败: ' + errors.message);
    }

    const refresh = () => {
      window.location.reload();
    };

    return React.createElement(EIPGroupListView, { items, CRClass, refresh });
  };

  return React.createElement(ResourceListProvider, {
    crdName: EIP_GROUP_CRD_NAME,
    labelSelector: labelSelector,
    children: renderContent,
  });
};

export default EIPGroupList;
