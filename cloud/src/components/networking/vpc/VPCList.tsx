// 云资源管理插件 - VPC 列表组件 (使用 Headlamp K8s 封装)

import React, { useState, useCallback } from 'react';
import { Modal, message } from 'antd';
import { ResourceListProvider, useResourceOperations, VPC_CRD_NAME } from '../../../hooks/useK8sResource';
import { VPCForm } from './VPCForm';
import { RESOURCE_TYPES, LABELS, ANNOTATIONS } from '../../../constants';

// VPC 列表视图组件
const VPCListView: React.FC<{
  items: any[] | null;
  CRClass: any;
  refresh: () => void;
}> = ({ items, CRClass, refresh }) => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingVPC, setEditingVPC] = useState<any | null>(null);

  const { create, remove } = useResourceOperations(CRClass);

  const handleCreate = useCallback(() => {
    setEditingVPC(null);
    setIsModalVisible(true);
  }, []);

  const handleEdit = useCallback((vpc: any) => {
    setEditingVPC(vpc);
    setIsModalVisible(true);
  }, []);

  const handleDelete = useCallback((vpc: any) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除 VPC "${vpc.metadata.annotations?.[ANNOTATIONS.RESOURCE_NAME] || vpc.metadata.name}" 吗？`,
      onOk: async () => {
        try {
          await remove(vpc.metadata.name, vpc.metadata.namespace);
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
      const vpcData = {
        apiVersion: 'kubeovn.io/v1',
        kind: 'Vpc',
        metadata: {
          name: values.name as string,
          annotations: {
            [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
            [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
          },
          labels: {
            [LABELS.RESOURCE_TYPE]: RESOURCE_TYPES.VPC,
          },
        },
        spec: {
          enableExternal: values.enableExternal as boolean,
        },
      };

      if (editingVPC) {
        // 更新操作
        const updatedVPC = {
          ...editingVPC,
          metadata: {
            ...editingVPC.metadata,
            annotations: {
              ...editingVPC.metadata.annotations,
              [ANNOTATIONS.RESOURCE_NAME]: values.resName as string,
              [ANNOTATIONS.RESOURCE_DESC]: values.resDesc as string,
            },
          },
          spec: {
            ...editingVPC.spec,
            enableExternal: values.enableExternal as boolean,
          },
        };
        const obj = new CRClass(updatedVPC);
        await obj.save();
        message.success('更新成功');
      } else {
        // 创建操作
        await create(vpcData);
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
      render: (item: any) => item.metadata?.annotations?.[ANNOTATIONS.RESOURCE_DESC],
    },
    {
      title: '外网访问',
      key: 'enableExternal',
      render: (item: any) => item.spec?.enableExternal ? '启用' : '禁用',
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
      React.createElement('button', { onClick: handleCreate }, '创建 VPC'),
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
      title: editingVPC ? '编辑 VPC' : '创建 VPC',
      visible: isModalVisible,
      onCancel: () => setIsModalVisible(false),
      footer: null,
    },
      React.createElement(VPCForm, {
        initialValues: editingVPC,
        onSubmit: handleSubmit,
        onCancel: () => setIsModalVisible(false),
      })
    )
  );
};

// VPC 列表组件
export const VPCList: React.FC = () => {
  const labelSelector = `${LABELS.RESOURCE_TYPE}=${RESOURCE_TYPES.VPC}`;

  const renderContent = (items: any[] | null, CRClass: any, errors: Error | null) => {
    if (errors) {
      return React.createElement('div', null, '加载失败: ' + errors.message);
    }

    const refresh = () => {
      window.location.reload();
    };

    return React.createElement(VPCListView, { items, CRClass, refresh });
  };

  return React.createElement(ResourceListProvider, {
    crdName: VPC_CRD_NAME,
    labelSelector: labelSelector,
    children: renderContent,
  });
};

export default VPCList;
