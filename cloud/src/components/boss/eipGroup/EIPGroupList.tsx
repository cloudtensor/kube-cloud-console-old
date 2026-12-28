// 云资源管理插件 - EIP 组列表组件

import React, { useCallback } from 'react';
import { Modal, message, Tag } from 'antd';
import { OvnEip } from '../../../types';
import { eipApi } from '../../../utils/api';
import { useResource } from '../../../hooks';
import { ResourceList, commonColumns } from '../../common/ResourceList';
import { getStatusColor } from '../../../utils/helpers';

export const EIPGroupList: React.FC = () => {
  const { data, loading, error, refresh } = useResource<OvnEip>({
    fetchFn: () => eipApi.list(),
  });

  const handleCreate = useCallback(() => {
    message.info('创建功能开发中');
  }, []);

  const handleDelete = useCallback((eip: OvnEip) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除 EIP "${eip.metadata.name}" 吗？`,
      onOk: async () => {
        try {
          await eipApi.delete(eip.metadata.name);
          message.success('删除成功');
          refresh();
        } catch (err) {
          message.error('删除失败: ' + (err as Error).message);
        }
      },
    });
  }, [refresh]);

  const columns = [
    commonColumns.name<OvnEip>(),
    {
      key: 'v4Ip',
      title: 'IP 地址',
      render: (_: unknown, record: OvnEip) => record.status?.v4Ip || record.spec.v4Ip || '-',
    },
    {
      key: 'macAddress',
      title: 'MAC 地址',
      render: (_: unknown, record: OvnEip) => record.status?.macAddress || record.spec.macAddress || '-',
    },
    {
      key: 'type',
      title: '类型',
      width: 100,
      render: (_: unknown, record: OvnEip) => record.spec.type,
    },
    {
      key: 'externalSubnet',
      title: 'EIP 组',
      render: (_: unknown, record: OvnEip) => record.spec.externalSubnet,
    },
    {
      key: 'ready',
      title: '状态',
      width: 100,
      render: (_: unknown, record: OvnEip) => (
        <Tag color={getStatusColor(record.status?.ready ? 'available' : 'pending')}>
          {record.status?.ready ? '可用' : '等待中'}
        </Tag>
      ),
    },
    commonColumns.creationTimestamp<OvnEip>(),
  ];

  return (
    <ResourceList<OvnEip>
      title="EIP 组管理"
      data={data}
      columns={columns}
      loading={loading}
      error={error}
      onRefresh={refresh}
      onCreate={handleCreate}
      onDelete={handleDelete}
      searchFields={['metadata.name', 'spec.v4Ip', 'spec.externalSubnet']}
    />
  );
};

export default EIPGroupList;
