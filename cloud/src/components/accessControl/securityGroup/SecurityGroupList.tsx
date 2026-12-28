// 云资源管理插件 - SecurityGroup 列表组件 (使用 Headlamp K8s 封装)

import React, { useState, useCallback } from 'react';
import { Modal, message } from 'antd';
import { ResourceListProvider, useResourceOperations, SECURITY_GROUP_CRD_NAME } from '../../../hooks/useK8sResource';
import { RESOURCE_TYPES, LABELS, ANNOTATIONS } from '../../../constants';

// SecurityGroup 列表视图组件
const SecurityGroupListView: React.FC<{
  items: any[] | null;
  CRClass: any;
  refresh: () => void;
}> = ({ items, CRClass, refresh }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingSG, setEditingSG] = useState<any | null>(null);

  const { create, remove } = useResourceOperations(CRClass);

  const handleCreate = useCallback(() => {
    setEditingSG(null);
    setIsModalVisible(true);
  }, []);

  const handleEdit = useCallback((sg: any) => {
    setEditingSG(sg);
    setIsModalVisible(true);
  }, []);

  const handleDelete = useCallback((sg: any) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除安全组 "${sg.metadata.annotations?.[ANNOTATIONS.RESOURCE_NAME] || sg.metadata.name}" 吗？`,
      onOk: async () => {
        try {
          await remove(sg.metadata.name, sg.metadata.namespace);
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
      const sgData = {
        apiVersion: 'kubeovn.io/v1',
        kind: 'SecurityGroup',
        metadata: {
          name: values.name as string,
          annotations: {
            [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
            [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
          },
          labels: {
            [LABELS.RESOURCE_TYPE]: RESOURCE_TYPES.SECURITY_GROUP,
          },
        },
        spec: {
          allowSameGroupTraffic: values.allowSameGroupTraffic as boolean ?? true,
        },
      };

      if (editingSG) {
        const updatedSG = {
          ...editingSG,
          metadata: {
            ...editingSG.metadata,
            annotations: {
              ...editingSG.metadata.annotations,
              [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
              [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
            },
          },
          spec: {
            ...editingSG.spec,
            allowSameGroupTraffic: values.allowSameGroupTraffic as boolean ?? true,
          },
        };
        const obj = new CRClass(updatedSG);
        await obj.save();
        message.success('更新成功');
      } else {
        await create(sgData);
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
      title: '描述',
      key: 'description',
      render: (item: any) => item.metadata?.annotations?.[ANNOTATIONS.RESOURCE_DESC] || '-',
    },
    {
      title: '同组流量',
      key: 'allowSameGroupTraffic',
      render: (item: any) => item.spec?.allowSameGroupTraffic ? '允许' : '禁止',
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
      React.createElement('button', { onClick: handleCreate }, '创建安全组'),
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
      title: editingSG ? '编辑安全组' : '创建安全组',
      visible: isModalVisible,
      onCancel: () => setIsModalVisible(false),
      footer: null,
    },
      React.createElement(SecurityGroupForm, {
        initialValues: editingSG,
        onSubmit: handleSubmit,
        onCancel: () => setIsModalVisible(false),
      })
    )
  );
};

// SecurityGroup 表单组件
const SecurityGroupForm: React.FC<{
  initialValues: any | null;
  onSubmit: (values: Record<string, unknown>) => void;
  onCancel: () => void;
}> = ({ initialValues, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<Record<string, unknown>>({
    name: initialValues?.metadata?.name || '',
    resName: initialValues?.metadata?.annotations?.[ANNOTATIONS.RESOURCE_NAME] || '',
    resDesc: initialValues?.metadata?.annotations?.[ANNOTATIONS.RESOURCE_DESC] || '',
    allowSameGroupTraffic: initialValues?.spec?.allowSameGroupTraffic ?? true,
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
        placeholder: 'sg-xxxxxxxxx',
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
      React.createElement('label', { style: labelStyle }, '允许同组流量'),
      React.createElement('select', {
        style: inputStyle,
        value: formData.allowSameGroupTraffic as boolean ? 'true' : 'false',
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => handleChange('allowSameGroupTraffic', e.target.value === 'true'),
      },
        React.createElement('option', { value: 'true' }, '允许'),
        React.createElement('option', { value: 'false' }, '禁止')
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

// SecurityGroup 列表组件
export const SecurityGroupList: React.FC = () => {
  const labelSelector = `${LABELS.RESOURCE_TYPE}=${RESOURCE_TYPES.SECURITY_GROUP}`;

  const renderContent = (items: any[] | null, CRClass: any, errors: Error | null) => {
    if (errors) {
      return React.createElement('div', null, '加载失败: ' + errors.message);
    }

    const refresh = () => {
      window.location.reload();
    };

    return React.createElement(SecurityGroupListView, { items, CRClass, refresh });
  };

  return React.createElement(ResourceListProvider, {
    crdName: SECURITY_GROUP_CRD_NAME,
    labelSelector: labelSelector,
    children: renderContent,
  });
};

export default SecurityGroupList;
