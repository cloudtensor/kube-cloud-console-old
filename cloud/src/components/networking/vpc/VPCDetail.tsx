// 云资源管理插件 - VPC 详情组件

import React from 'react';
import { useParams } from 'react-router-dom';
import { Card, Descriptions, Tag, Spin, Alert, Tabs } from 'antd';
import { VPC } from '../../../types';
import { vpcApi } from '../../../utils/api';
import { useResourceDetail } from '../../../hooks';
import { ANNOTATIONS } from '../../../constants';
import { formatDate } from '../../../utils/helpers';

const { TabPane } = Tabs;

export const VPCDetail: React.FC = () => {
  const { name } = useParams<{ name: string }>();

  const { data: vpc, loading, error } = useResourceDetail<VPC>({
    fetchFn: () => vpcApi.get(name || ''),
    autoFetch: !!name,
  });

  if (loading) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 24 }}>
        <Alert message="加载失败" description={error.message} type="error" />
      </div>
    );
  }

  if (!vpc) {
    return (
      <div style={{ padding: 24 }}>
        <Alert message="VPC 不存在" type="warning" />
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <Card title={vpc.metadata.annotations?.[ANNOTATIONS.RESOURCE_NAME] || vpc.metadata.name}>
        <Tabs defaultActiveKey="basic">
          <TabPane tab="基本信息" key="basic">
            <Descriptions bordered column={2}>
              <Descriptions.Item label="资源 ID">{vpc.metadata.name}</Descriptions.Item>
              <Descriptions.Item label="资源名称">
                {vpc.metadata.annotations?.[ANNOTATIONS.RESOURCE_NAME] || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="VPC 网段">
                {vpc.metadata.annotations?.[ANNOTATIONS.VPC_NETWORK_CIDRS] || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="外网访问">
                {vpc.spec.enableExternal ? (
                  <Tag color="green">已开启</Tag>
                ) : (
                  <Tag>未开启</Tag>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="子网数">
                {vpc.status?.subnets?.length || 0}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间">
                {formatDate(vpc.metadata.creationTimestamp)}
              </Descriptions.Item>
              <Descriptions.Item label="资源描述" span={2}>
                {vpc.metadata.annotations?.[ANNOTATIONS.RESOURCE_DESC] || '-'}
              </Descriptions.Item>
            </Descriptions>
          </TabPane>

          <TabPane tab="关联子网" key="subnets">
            {vpc.status?.subnets && vpc.status.subnets.length > 0 ? (
              <ul>
                {vpc.status.subnets.map(subnet => (
                  <li key={subnet}>{subnet}</li>
                ))}
              </ul>
            ) : (
              <Alert message="暂无关联子网" type="info" />
            )}
          </TabPane>

          <TabPane tab="静态路由" key="routes">
            {vpc.spec.staticRoutes && vpc.spec.staticRoutes.length > 0 ? (
              <Descriptions bordered column={3}>
                {vpc.spec.staticRoutes.map((route, index) => (
                  <React.Fragment key={index}>
                    <Descriptions.Item label="目标网段">{route.cidr}</Descriptions.Item>
                    <Descriptions.Item label="下一跳">{route.nextHopIP}</Descriptions.Item>
                    <Descriptions.Item label="策略">{route.policy}</Descriptions.Item>
                  </React.Fragment>
                ))}
              </Descriptions>
            ) : (
              <Alert message="暂无静态路由" type="info" />
            )}
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
};

export default VPCDetail;
