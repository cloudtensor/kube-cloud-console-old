# TabDetails 组件使用示例

## 基础用法

### 1. 使用 resourceLoader 自动加载资源

```tsx
import React from 'react';
import { TabDetails, TabItem } from '../common/TabDetails';
import { NameValueTableRow } from '@kinvolk/headlamp-plugin/lib/CommonComponents';

function VpcDetailsPage({ name }: { name: string }) {
  const header = {
    title: resource => `VPC: ${resource.metadata.name}`,
    extraInfo: (resource): NameValueTableRow[] => [
      { name: 'CIDR', value: resource.spec.cidr || '-' },
      { name: '状态', value: resource.status.phase || '-' },
      { name: '默认子网', value: resource.spec.defaultSubnet || '-' },
    ],
  };

  const tabs: TabItem[] = [
    {
      id: 'subnets',
      label: '子网',
      contentRenderer: SubnetsTabContent,
    },
    {
      id: 'routes',
      label: '路由表',
      contentRenderer: RoutesTabContent,
    },
  ];

  return (
    <TabDetails
      resourceLoader={{
        crd: 'vpcs.kubeovn.io',
        name: name,
        namespace: '-',
      }}
      header={header}
      tabs={tabs}
    />
  );
}
```

### 2. 使用外部传入的 resource

```tsx
import React from 'react';
import { TabDetails, TabItem } from '../common/TabDetails';

function VpcDetailsWithResource({ resource }: { resource: any }) {
  const tabs: TabItem[] = [
    {
      id: 'basic',
      label: '基本信息',
      content: <BasicInfoPanel resource={resource} />,
    },
    {
      id: 'subnets',
      label: '子网',
      badge: resource?.status?.subnets?.[0]?.length || 0,
      contentRenderer: SubnetsTabContent,
    },
  ];

  return <TabDetails resource={resource} tabs={tabs} />;
}
```

### 3. 使用 contentRenderer 渲染组件

```tsx
import React from 'react';
import { TabDetails, TabContentProps } from '../common/TabDetails';

function SubnetDetailContent({ resource, subnetName }: TabContentProps & { subnetName: string }) {
  return (
    <div>
      <h3>VPC: {resource?.metadata?.name}</h3>
      <p>子网: {subnetName}</p>
    </div>
  );
}

function RendererExample({ resource }: { resource: any }) {
  const tabs = [
    {
      id: 'subnet-a',
      label: 'subnet-a',
      contentRenderer: SubnetDetailContent,
      contentProps: {
        subnetName: 'subnet-a',
      },
    },
    {
      id: 'subnet-b',
      label: 'subnet-b',
      contentRenderer: SubnetDetailContent,
      contentProps: {
        subnetName: 'subnet-b',
      },
    },
  ];

  return <TabDetails resource={resource} tabs={tabs} />;
}
```

### 4. Tab 位置切换 (position='left')

```tsx
import React from 'react';
import { TabDetails } from '../common/TabDetails';

function LeftPositionExample({ resource }: { resource: any }) {
  const tabs = [
    { id: 'tab1', label: 'Tab 1', content: <div>内容 1</div> },
    { id: 'tab2', label: 'Tab 2', content: <div>内容 2</div> },
    { id: 'tab3', label: 'Tab 3', content: <div>内容 3</div> },
  ];

  return <TabDetails position="left" resource={resource} tabs={tabs} />;
}
```

## 高级用法

### 5. 动态 label 和 badge

```tsx
import React from 'react';
import { TabDetails, TabItem } from '../common/TabDetails';

function DynamicTabsExample({ resource }: { resource: any }) {
  const tabs: TabItem[] = [
    {
      id: 'subnets',
      label: res => `子网 (${res?.status?.subnets?.[0]?.length || 0})`,
      badge: res => res?.status?.subnets?.[0]?.length || 0,
      contentRenderer: SubnetsTabContent,
    },
    {
      id: 'errors',
      label: res => `错误 (${res?.status?.errorCount || 0})`,
      badge: res => res?.status?.errorCount || 0,
      contentRenderer: ErrorsTabContent,
    },
  ];

  return <TabDetails resource={resource} tabs={tabs} />;
}
```

### 6. 使用 sharedProps 传递公共属性

当多个 Tab 内容组件需要接收相同的属性时（如翻译函数 `t`），可以使用 `sharedProps` 自动传递：

```tsx
import React from 'react';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { TabDetails, TabContentProps } from '../common/TabDetails';

interface SubnetContentProps extends TabContentProps {
  t: (key: string) => string;
}

function SubnetContent({ resource, t }: SubnetContentProps) {
  return (
    <div>
      <h3>{t('Subnet Details')}</h3>
      <p>
        {t('VPC')}: {resource?.metadata?.name}
      </p>
    </div>
  );
}

function RouteContent({ resource, t }: TabContentProps) {
  return (
    <div>
      <h3>{t('Route Table')}</h3>
    </div>
  );
}

function SharedPropsExample({ name }: { name: string }) {
  const { t } = useTranslation('kube-ovn-plugin');

  const tabs = [
    {
      id: 'subnets',
      label: t('Subnets'),
      contentRenderer: SubnetContent,
    },
    {
      id: 'routes',
      label: t('Routes'),
      contentRenderer: RouteContent,
    },
  ];

  return (
    <TabDetails
      resourceLoader={{
        crd: 'vpcs.kubeovn.io',
        name: name,
        namespace: '-',
      }}
      sharedProps={{ t }}
      tabs={tabs}
    />
  );
}
```

**sharedProps 传递顺序**：

1. `sharedProps` 中的属性会传递给所有 Tab 内容组件
2. Tab 的 `contentProps` 会覆盖 `sharedProps` 中的同名属性
3. `resource` 属性始终自动传入，无需手动指定

### 7. 使用 tabAreaActions 在 Tab 区域放置操作按钮

当使用 `position='left'` 布局时，可以使用 `tabAreaActions` 在 Tab 列表区域放置操作按钮（如创建按钮），使布局更加紧凑美观：

```tsx
import React from 'react';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { TabDetails, TabAreaActionsConfig, TabContentProps } from '../common/TabDetails';
import { ActionButton } from '@kinvolk/headlamp-plugin/lib/CommonComponents';

function SubnetContent({ resource, subnetName }: TabContentProps & { subnetName: string }) {
  return (
    <div>
      <h3>子网: {subnetName}</h3>
      <p>VPC: {resource?.metadata?.name}</p>
    </div>
  );
}

function SubnetsSection({ resource, onCreateSubnet }: TabContentProps & { onCreateSubnet: () => void }) {
  const { t } = useTranslation('kube-ovn-plugin');
  const subnets = resource?.status?.subnets?.[0] || [];

  if (!subnets || subnets.length === 0) {
    return <div>{t('No subnets found')}</div>;
  }

  const tabs = subnets.map((subnetName: string) => ({
    id: subnetName,
    label: subnetName,
    contentRenderer: SubnetContent,
    contentProps: { subnetName },
  }));

  const tabAreaActions: TabAreaActionsConfig = {
    position: 'top',
    actions: [
      <ActionButton
        key="create-subnet"
        color="primary"
        description={t('Create Subnet')}
        icon="mdi:plus"
        onClick={onCreateSubnet}
      />,
    ],
  };

  return (
    <TabDetails
      position="left"
      resource={resource}
      sharedProps={{ t }}
      tabAreaActions={tabAreaActions}
      tabs={tabs}
    />
  );
}
```

**tabAreaActions 配置说明**：

| 属性       | 说明                                       |
| ---------- | ------------------------------------------ |
| `position` | `'top'` 或 `'bottom'`，默认 `'top'`        |
| `actions`  | 操作按钮数组，支持函数形式 `(resource) => ReactNode[]` |
| `show`     | 是否显示，默认 `true`                      |

### 8. 嵌套 TabDetails

```tsx
import React from 'react';
import { TabDetails, TabContentProps } from '../common/TabDetails';
import { SimpleTable } from '@kinvolk/headlamp-plugin/lib/CommonComponents';

function SubnetInstancesTable({ resource }: TabContentProps) {
  return (
    <SimpleTable
      columns={[
        { label: '名称', datum: 'metadata.name' },
        { label: 'IP', datum: 'status.podIP' },
      ]}
      rows={resource?.instances || []}
    />
  );
}

function SubnetsTabContent({ resource }: TabContentProps) {
  const subnets = resource?.status?.subnets?.[0] || [];

  if (!subnets || subnets.length === 0) {
    return <div>暂无子网</div>;
  }

  const tabs = subnets.map((subnetName: string) => ({
    id: subnetName,
    label: subnetName,
    contentRenderer: SubnetInstancesTable,
  }));

  return <TabDetails position="left" resource={resource} tabs={tabs} />;
}

function VpcDetails({ name }: { name: string }) {
  const tabs = [
    {
      id: 'basic-info',
      label: '基本信息',
      contentRenderer: BasicInfoContent,
    },
    {
      id: 'subnets',
      label: '子网列表',
      contentRenderer: SubnetsTabContent,
    },
    {
      id: 'route-table',
      label: '路由表',
      contentRenderer: RouteTableContent,
    },
  ];

  return (
    <TabDetails
      position="top"
      resourceLoader={{
        crd: 'vpcs.kubeovn.io',
        name: name,
        namespace: '-',
      }}
      header={{
        title: res => `VPC: ${res?.metadata?.name}`,
        extraInfo: res => [
          { name: 'CIDR', value: res?.spec?.cidr || '-' },
          { name: '状态', value: res?.status?.phase || '-' },
        ],
      }}
      tabs={tabs}
    />
  );
}
```

### 9. 自定义 Header 渲染

```tsx
import React from 'react';
import { TabDetails, HeaderRendererProps } from '../common/TabDetails';
import { Box, Typography, Button } from '@mui/material';

function CustomHeader({ title, resource, onRefresh }: HeaderRendererProps) {
  return (
    <Box sx={{ p: 2, bgcolor: 'primary.main', color: 'white', mb: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h5">{title}</Typography>
        <Box>
          <Button variant="contained" color="secondary" onClick={onRefresh}>
            刷新
          </Button>
        </Box>
      </Box>
      <Typography variant="body2" sx={{ mt: 1 }}>
        资源: {resource?.metadata?.name}
      </Typography>
    </Box>
  );
}

function CustomHeaderExample({ name }: { name: string }) {
  const tabs = [{ id: 'tab1', label: 'Tab 1', content: <div>内容</div> }];

  return (
    <TabDetails
      resourceLoader={{
        crd: 'vpcs.kubeovn.io',
        name: name,
        namespace: '-',
      }}
      header={{
        title: '自定义 Header 示例',
        customRenderer: CustomHeader,
        customProps: {
          onRefresh: () => console.log('refresh'),
        },
      }}
      tabs={tabs}
    />
  );
}
```

### 10. 使用函数形式的 content

```tsx
import React from 'react';
import { TabDetails, TabItem } from '../common/TabDetails';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';

function FunctionContentExample({ name }: { name: string }) {
  const tabs: TabItem[] = [
    {
      id: 'overview',
      label: '概览',
      content: resource => (
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">{resource?.metadata?.name}</Typography>
          <Typography>CIDR: {resource?.spec?.cidr}</Typography>
        </Paper>
      ),
    },
    {
      id: 'status',
      label: '状态',
      content: resource => (
        <Paper sx={{ p: 2 }}>
          <Typography>状态: {resource?.status?.phase}</Typography>
        </Paper>
      ),
    },
  ];

  return (
    <TabDetails
      resourceLoader={{
        crd: 'vpcs.kubeovn.io',
        name: name,
        namespace: '-',
      }}
      tabs={tabs}
    />
  );
}
```

### 11. 动态生成 Tab 列表

```tsx
import React from 'react';
import { TabDetails, TabContentProps } from '../common/TabDetails';

function DynamicTabsFromResource({ name }: { name: string }) {
  const tabs: TabItem[] = [
    {
      id: 'overview',
      label: '概览',
      contentRenderer: OverviewContent,
    },
    {
      id: 'subnets-dynamic',
      label: resource => {
        const count = resource?.status?.subnets?.[0]?.length || 0;
        return `子网 (${count})`;
      },
      badge: resource => resource?.status?.subnets?.[0]?.length || 0,
      contentRenderer: SubnetsContent,
    },
  ];

  return (
    <TabDetails
      resourceLoader={{
        crd: 'vpcs.kubeovn.io',
        name: name,
        namespace: '-',
      }}
      tabs={tabs}
      defaultTab="overview"
    />
  );
}
```

### 12. 使用 onTabChange 阻止 Tab 切换

当 Tab 内容有未保存的修改时，可以使用 `onTabChange` 回调来阻止用户切换 Tab：

```tsx
import React, { useState, useCallback } from 'react';
import { TabDetails, TabContentProps } from '../common/TabDetails';

function TabWithUnsavedChanges({ name }: { name: string }) {
  const [unsavedTabs, setUnsavedTabs] = useState<Set<string>>(new Set());

  const handleHasChanges = useCallback((tabId: string, hasChanges: boolean) => {
    setUnsavedTabs(prev => {
      const next = new Set(prev);
      if (hasChanges) {
        next.add(tabId);
      } else {
        next.delete(tabId);
      }
      return next;
    });
  }, []);

  const handleTabChange = useCallback(
    (newTabId: string, currentTabId: string) => {
      if (unsavedTabs.has(currentTabId)) {
        return confirm('当前 Tab 有未保存的修改，确定要离开吗？');
      }
      return true;
    },
    [unsavedTabs]
  );

  const tabs = [
    {
      id: 'tab1',
      label: 'Tab 1',
      contentRenderer: TabContent,
      contentProps: {
        onHasChanges: (hasChanges: boolean) => handleHasChanges('tab1', hasChanges),
      },
    },
    {
      id: 'tab2',
      label: 'Tab 2',
      contentRenderer: TabContent,
      contentProps: {
        onHasChanges: (hasChanges: boolean) => handleHasChanges('tab2', hasChanges),
      },
    },
  ];

  return (
    <TabDetails
      resourceLoader={{
        crd: 'vpcs.kubeovn.io',
        name: name,
        namespace: '-',
      }}
      tabs={tabs}
      onTabChange={handleTabChange}
    />
  );
}
```

**`onTabChange` 参数说明**：

| 参数           | 类型     | 说明                 |
| -------------- | -------- | -------------------- |
| `newTabId`     | `string` | 用户要切换到的 Tab ID |
| `currentTabId` | `string` | 当前激活的 Tab ID    |

**返回值**：
- 返回 `true`：允许切换
- 返回 `false`：阻止切换
- 返回 `Promise<boolean>`：异步验证后决定是否切换

## 完整示例：VPC 详情页

```tsx
import React from 'react';
import { useTranslation } from '@kinvolk/headlamp-plugin/lib';
import { NameValueTableRow, SimpleTable } from '@kinvolk/headlamp-plugin/lib/CommonComponents';
import { TabDetails, TabContentProps, TabItem } from '../common/TabDetails';

function SubnetInstancesTable({ resource }: TabContentProps) {
  const { t } = useTranslation('kube-ovn-plugin');

  return (
    <SimpleTable
      columns={[
        { label: t('Name'), datum: 'metadata.name' },
        { label: t('IP'), datum: 'status.podIP' },
        { label: t('Status'), datum: 'status.phase' },
      ]}
      rows={resource?.instances || []}
    />
  );
}

function SubnetsTabContent({ resource }: TabContentProps) {
  const { t } = useTranslation('kube-ovn-plugin');
  const subnets = resource?.status?.subnets?.[0] || [];

  if (!subnets || subnets.length === 0) {
    return <div>{t('No subnets found')}</div>;
  }

  const tabs = subnets.map((subnetName: string) => ({
    id: subnetName,
    label: subnetName,
    contentRenderer: SubnetInstancesTable,
  }));

  return <TabDetails position="left" resource={resource} tabs={tabs} />;
}

function RouteTableContent({ resource }: TabContentProps) {
  const routes = resource?.spec?.routes || [];

  return (
    <SimpleTable
      columns={[
        { label: '目的地', datum: 'destination' },
        { label: '下一跳', datum: 'nextHop' },
      ]}
      rows={routes}
    />
  );
}

export function VpcDetailsPage({ name }: { name: string }) {
  const { t } = useTranslation('kube-ovn-plugin');

  const header = {
    title: (resource: any) => `${resource?.kind}: ${resource?.metadata?.name}`,
    extraInfo: (resource: any): NameValueTableRow[] => [
      { name: t('CIDR'), value: resource?.spec?.cidr || '-' },
      { name: t('Status'), value: resource?.status?.phase || '-' },
      { name: t('Default Subnet'), value: resource?.spec?.defaultSubnet || '-' },
    ],
  };

  const tabs: TabItem[] = [
    {
      id: 'subnets',
      label: t('Subnets'),
      badge: (resource: any) => resource?.status?.subnets?.[0]?.length || 0,
      contentRenderer: SubnetsTabContent,
    },
    {
      id: 'route-table',
      label: t('Route Table'),
      contentRenderer: RouteTableContent,
    },
  ];

  return (
    <TabDetails
      position="top"
      resourceLoader={{
        crd: 'vpcs.kubeovn.io',
        name: name,
        namespace: '-',
      }}
      header={header}
      tabs={tabs}
    />
  );
}
```

## 从 URL 获取资源名称

```tsx
import React from 'react';
import { useParams } from 'react-router-dom';
import { TabDetails } from '../common/TabDetails';

export function VpcDetailsFromURL() {
  const params = useParams();
  const name = params.name;

  if (!name) {
    return <div>缺少资源名称</div>;
  }

  return (
    <TabDetails
      resourceLoader={{
        crd: 'vpcs.kubeovn.io',
        name: name,
        namespace: '-',
      }}
      header={{
        title: res => `VPC: ${res?.metadata?.name}`,
      }}
      tabs={[{ id: 'info', label: '信息', contentRenderer: InfoContent }]}
    />
  );
}
```

## 注意事项

1. **资源加载**：必须提供 `resourceLoader` 或 `resource` 其中之一
2. **Tab ID 唯一性**：确保每个 Tab 的 `id` 在同一 `TabDetails` 内唯一
3. **content vs contentRenderer**：
   - 使用 `content` 适合静态内容或简单组件
   - 使用 `contentRenderer` 适合需要传递参数的复杂组件
4. **嵌套层级**：建议嵌套不超过 2-3 层，避免 UI 过于复杂
5. **性能优化**：对于大量 Tab，考虑使用虚拟滚动或分页
