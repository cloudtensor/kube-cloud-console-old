// 云资源管理插件 - 资源列表组件

import React, { useState, useMemo } from 'react';
import {
  Card,
  Table,
  Button,
  Space,
  Input,
  Tag,
  Empty,
  Spin,
  Alert,
  Typography,
} from 'antd';
import {
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { ColumnDef } from '../../../types';
import { formatDate, getStatusColor, getStatusText } from '../../../utils/helpers';

const { Title } = Typography;

interface ResourceListProps<T> {
  title: string;
  data: T[];
  columns: ColumnDef<T>[];
  loading?: boolean;
  error?: Error | { message: string } | null;
  total?: number;
  pageSize?: number;
  currentPage?: number;
  onPageChange?: (page: number, pageSize: number) => void;
  onRefresh?: () => void;
  onCreate?: () => void;
  onEdit?: (record: T) => void;
  onDelete?: (record: T) => void;
  rowKey?: string | ((record: T) => string);
  searchFields?: string[];
  extraActions?: React.ReactNode;
}

export function ResourceList<T extends Record<string, unknown> = Record<string, unknown>>({
  title,
  data,
  columns,
  loading = false,
  error = null,
  total,
  pageSize = 10,
  currentPage = 1,
  onPageChange,
  onRefresh,
  onCreate,
  onEdit,
  onDelete,
  rowKey = 'metadata.name',
  searchFields = ['metadata.name'],
  extraActions,
}: ResourceListProps<T>) {
  const [searchText, setSearchText] = useState('');

  const filteredData = useMemo(() => {
    if (!searchText) return data;
    const lowerSearch = searchText.toLowerCase();
    return data.filter(item =>
      searchFields.some(field => {
        const value = getNestedValue(item, field);
        return String(value).toLowerCase().includes(lowerSearch);
      })
    );
  }, [data, searchText, searchFields]);

  const tableColumns = useMemo(() => {
    const baseColumns = columns.map(col => ({
      ...col,
      key: col.key,
      dataIndex: col.dataIndex || col.key,
      title: col.title,
    })) as Array<{ key: string; dataIndex: string; title: string; width?: number; render?: (value: unknown, record: T) => React.ReactNode }>;

    if (onEdit || onDelete) {
      baseColumns.push({
        key: 'actions',
        dataIndex: 'actions',
        title: '操作',
        width: 150,
        render: (_: unknown, record: T) => (
          <Space>
            {onEdit && (
              <Button type="link" size="small" onClick={() => onEdit(record)}>
                编辑
              </Button>
            )}
            {onDelete && (
              <Button type="link" danger size="small" onClick={() => onDelete(record)}>
                删除
              </Button>
            )}
          </Space>
        ),
      });
    }

    return baseColumns;
  }, [columns, onEdit, onDelete]);

  const getRowKey = (record: T): string => {
    if (typeof rowKey === 'function') {
      return rowKey(record);
    }
    return getNestedValue(record, rowKey) as string;
  };

  if (error) {
    return (
      <Card>
        <Alert
          message="加载失败"
          description={error.message}
          type="error"
          showIcon
        />
      </Card>
    );
  }

  return (
    <Card>
      <div style={{ marginBottom: 16 }}>
        <Space style={{ marginBottom: 16 }} wrap>
          <Title level={4} style={{ margin: 0 }}>{title}</Title>
          {onCreate && (
            <Button type="primary" icon={<PlusOutlined />} onClick={onCreate}>
              创建
            </Button>
          )}
          {onRefresh && (
            <Button icon={<ReloadOutlined />} onClick={onRefresh}>
              刷新
            </Button>
          )}
          <Input.Search
            placeholder="搜索..."
            allowClear
            onSearch={setSearchText}
            onChange={e => setSearchText(e.target.value)}
            style={{ width: 250 }}
            prefix={<SearchOutlined />}
          />
          {extraActions}
        </Space>
      </div>

      <Spin spinning={loading}>
        <Table
          dataSource={filteredData}
          columns={tableColumns}
          rowKey={getRowKey}
          pagination={
            onPageChange
              ? {
                  current: currentPage,
                  pageSize,
                  total,
                  onChange: onPageChange,
                  showSizeChanger: true,
                  showTotal: (total) => `共 ${total} 条`,
                }
              : false
          }
          locale={{
            emptyText: <Empty description="暂无数据" />,
          }}
        />
      </Spin>
    </Card>
  );
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce((acc: unknown, key: string) => {
    if (acc && typeof acc === 'object') {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

// 常用列定义
export const commonColumns = {
  name: <T extends { metadata?: { name?: string; annotations?: Record<string, string> } }>(): ColumnDef<T> => ({
    key: 'name',
    title: '名称',
    render: (_: unknown, record: T) => {
      const displayName = record.metadata?.annotations?.['cloudResName'];
      const name = record.metadata?.name;
      return (
        <div>
          {displayName && <div>{displayName}</div>}
          <div style={{ fontSize: 12, color: '#999' }}>{name}</div>
        </div>
      );
    },
  }),

  creationTimestamp: <T extends { metadata?: { creationTimestamp?: string } }>(): ColumnDef<T> => ({
    key: 'creationTimestamp',
    title: '创建时间',
    width: 180,
    render: (_: unknown, record: T) => formatDate(record.metadata?.creationTimestamp),
  }),

  status: <T extends { status?: { phase?: string; conditions?: Array<{ type: string; status: string }> } }>(
    statusField = 'status.phase'
  ): ColumnDef<T> => ({
    key: 'status',
    title: '状态',
    width: 120,
    render: (_: unknown, record: T) => {
      const status = getNestedValue(record as Record<string, unknown>, statusField) as string || 'unknown';
      return (
        <Tag color={getStatusColor(status)}>
          {getStatusText(status)}
        </Tag>
      );
    },
  }),
};

export default ResourceList;
