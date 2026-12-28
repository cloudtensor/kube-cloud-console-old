# Cloud 模块代码架构说明

## 目录结构

```
src/cloud/
├── README.md                      # 本文件，架构说明文档
├── types.tsx                      # 公共类型定义
├── utils.tsx                      # 公共工具函数
├── index.tsx                      # 总入口文件，汇总所有模块并注册路由
├── networking/                    # 网络模块 (二级)
│   ├── index.tsx                 # 网络模块汇总入口
│   ├── vpc.tsx                   # VPC网络 (三级)
│   ├── privateNetwork.tsx        # 私有网络 (三级)
│   ├── routeTable.tsx            # 路由表 (三级)
│   ├── publicIP.tsx              # 公网IP (三级)
│   ├── loadBalancer.tsx          # 负载均衡器 (三级)
│   ├── natGateway.tsx            # NAT网关 (三级)
│   ├── edgeRouter.tsx            # 边界路由器 (三级)
│   ├── networkTrafficMirroring.tsx # 网络流量镜像 (三级)
│   └── intranetDnsAliases.tsx    # 内网域名别名 (三级)
├── compute/                       # 计算模块 (二级)
│   ├── index.tsx                 # 计算模块汇总入口
│   ├── cloudServers.tsx          # 云服务器 (三级)
│   ├── images.tsx                # 镜像 (三级)
│   ├── sshKeys.tsx               # SSH密钥 (三级)
│   ├── devices.tsx               # 设备 (三级)
│   └── networkInterfaces.tsx     # 网卡 (三级)
├── storage/                       # 存储模块 (二级)
│   ├── index.tsx                 # 存储模块汇总入口
│   ├── disks.tsx                 # 硬盘 (三级)
│   ├── backup.tsx                # 备份 (三级)
│   └── sharedStorage.tsx         # 共享存储 (三级)
├── accessControl/                 # 访问控制模块 (二级)
│   ├── index.tsx                 # 访问控制模块汇总入口
│   ├── securityGroups.tsx        # 安全组 (三级)
│   └── networkAccessControl.tsx  # 网络访问控制 (三级)
└── boss/                         # 云管BOSS模块 (二级)
    ├── index.tsx                 # BOSS模块汇总入口
    ├── baseNetwork.tsx           # 基础网络 (三级)
    ├── eipAccessPoint.tsx        # EIP接入口 (三级)
    └── eipGroup.tsx              # EIP组 (三级)
```

## 模块层级结构

```
云 (Cloud)                        # 一级菜单
├── 计算 (Compute)                # 二级模块
│   ├── 云服务器 (Cloud Servers)  # 三级功能
│   ├── 镜像 (Images)            # 三级功能
│   ├── SSH密钥 (SSH Keys)       # 三级功能
│   ├── 设备 (Devices)            # 三级功能
│   └── 网卡 (Network Interfaces) # 三级功能
├── 网络 (Networking)             # 二级模块
│   ├── VPC网络 (VPC Network)     # 三级功能
│   ├── 公网IP (Public IPs)       # 三级功能
│   ├── 负载均衡器 (Load Balancer) # 三级功能
│   ├── NAT网关 (NAT Gateway)     # 三级功能
│   ├── 私有网络 (Private Network) # 三级功能
│   ├── 路由表 (Route Table)      # 三级功能
│   ├── 边界路由器 (Edge Router)   # 三级功能
│   ├── 网络流量镜像 (Network Traffic Mirroring) # 三级功能
│   └── 内网域名别名 (Intranet DNS Aliases) # 三级功能
├── 存储 (Storage)                # 二级模块
│   ├── 硬盘 (Disks)              # 三级功能
│   ├── 备份 (Backup)             # 三级功能
│   └── 共享存储 (Shared Storage)  # 三级功能
└── 访问控制 (Access Control)     # 二级模块
    ├── 安全组 (Security Groups)  # 三级功能
    └── 网络访问控制 (Network Access Control) # 三级功能
└── 云管BOSS (BOSS)              # 二级模块
    ├── 基础网络 (Base Network)  # 三级功能
    ├── EIP接入口 (EIP Access Point) # 三级功能
    └── EIP组 (EIP Group)        # 三级功能
```

## 设计原则

### 1. 模块化拆分

- 每个三级功能对应一个独立文件
- 每个文件包含：SidebarEntry 配置、RouteConfig 配置、组件渲染函数
- 每个二级模块包含一个 index.ts 汇总文件

### 2. 工具函数

提供工具函数简化组件创建：

- `createSectionComponent`: 创建占位组件（默认显示组件）

### 3. 依赖关系

- 三级功能文件 → 依赖 `utils.ts` (工厂函数) 和 `types.ts` (类型)
- 二级模块 index.ts → 导出其下所有三级功能文件
- 总入口 `index.ts` → 汇总所有二级模块的功能

## 文件说明

### types.tsx

定义三个核心类型接口：

```typescript
export interface SidebarEntry {
  parent: string | null; // 父级菜单名称，一级菜单为 null
  name: string; // 菜单名称（唯一标识）
  label: string; // 显示标签（国际化）
  url: string; // URL 路径
  icon?: string; // 图标
}

export interface RouteConfig {
  path: string; // 路由路径
  sidebar: string; // 关联的侧边栏名称
  name: string; // 路由名称
  exact: boolean; // 是否精确匹配
  component: () => React.ReactNode; // 组件渲染函数
}

export interface RouteRegistration {
  sidebar?: SidebarEntry; // 可选的侧边栏配置
  routes: RouteConfig[]; // 路由配置数组
}
```

### utils.tsx

提供工具函数：

#### createSectionComponent

创建占位组件，用于未实现的功能页面。作为默认显示组件使用。

示例：

```typescript
const Section = createSectionComponent(
  t,
  `${t('Cloud')} / ${t('Networking')} / ${t('VPC Network')}`,
  'This is VPC Network'
);
return <Section />;
```

### 三级功能文件示例

每个三级功能文件导出一个 `xxxRegistration` 函数：

```typescript
import { vpcDisplayComponent } from '../../components/networking';

export const vpcRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking', // 所属二级模块
      name: 'vpc', // 功能名称
      label: t('VPC Network'), // 国际化标签
      url: '/cloud/networking/vpc', // URL 路径
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/vpc',
        sidebar: 'vpc',
        name: 'vpcRoute',
        exact: true,
        component: () => vpcDisplayComponent(t),
      },
    ],
  };
};
```

### 二级模块 index.tsx

汇总并导出其下所有三级功能：

```typescript
import { RouteRegistration } from '../types';

export * from './vpc';
export * from './privateNetwork';
// ... 其他三级功能

export * from './vpc';
export * from './privateNetwork';
// ... 其他三级功能

export const networkingRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'cloud',
      name: 'networking',
      label: t('Networking'),
      url: '/cloud/networking',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking',
        sidebar: 'networking',
        name: 'networkingRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Networking')}`,
            'This is networking'
          );
          return <Section />;
        },
      },
    ],
  };
};
```

### index.tsx (总入口)

汇总所有模块并注册路由：

```typescript
import { registerRoute, registerSidebarEntry } from '@kinvolk/headlamp-plugin/lib';
import { vpcRegistration, ... } from './networking';
import { cloudServersRegistration, ... } from './compute';
// ... 其他模块

const getRouteRegistrations = (t: any): RouteRegistration[] => [
  // Cloud 一级菜单
  { sidebar: {...}, routes: [...] },
  // 各个三级功能
  vpcRegistration(t),
  cloudServersRegistration(t),
  // ... 其他功能
];

export default function cloudSidebar(t: any) {
  const registrations = getRouteRegistrations(t);
  registrations.forEach(({ sidebar, routes }) => {
    if (sidebar) registerSidebarEntry(sidebar);
    routes.forEach(route => registerRoute(route));
  });
}
```

## 添加新功能

### 添加新的三级功能

1. 在对应的二级模块目录下创建新文件，如 `networking/newFeature.tsx`
2. 创建注册函数：

   ```typescript
   import { createSectionComponent } from '../utils';

   export const newFeatureRegistration = (t: any) => {
     return {
       sidebar: {
         parent: 'networking',
         name: 'newFeature',
         label: t('New Feature'),
         url: '/cloud/networking/newFeature',
         icon: 'mdi:comment-quote',
       },
       routes: [
         {
           path: '/cloud/networking/newFeature',
           sidebar: 'newFeature',
           name: 'newFeatureRoute',
           exact: true,
           component: () => {
             // 组件实现
             return <YourComponent />;
           },
         },
       ],
     };
   };
   ```

3. 在二级模块的 `index.tsx` 中导出：
   ```typescript
   export * from './newFeature';
   ```
4. 在总入口 `index.tsx` 中导入并添加到路由列表：

   ```typescript
   import { newFeatureRegistration } from './networking';

   const getRouteRegistrations = (t: any): RouteRegistration[] => [
     // ...
     newFeatureRegistration(t),
   ];
   ```

对于未实现的功能，使用 `createSectionComponent` 作为默认显示组件：

```typescript
component: () => {
  const Section = createSectionComponent(
    t,
    `${t('Cloud')} / ${t('Networking')} / ${t('New Feature')}`,
    'This is New Feature'
  );
  return <Section />;
},
```

### 添加新的二级模块

1. 创建新目录，如 `newModule/`
2. 创建模块内的三级功能文件
3. 创建 `index.tsx` 汇总文件
4. 在总入口 `index.tsx` 中导入并添加到路由列表

## 常见场景

### 使用默认显示组件

对于暂未实现的功能，使用 `createSectionComponent` 作为默认显示组件：

```typescript
import { createSectionComponent } from '../utils';

export const placeholderRegistration = (t: any) => {
  return {
    sidebar: {
      parent: 'networking',
      name: 'placeholder',
      label: t('Placeholder'),
      url: '/cloud/networking/placeholder',
      icon: 'mdi:comment-quote',
    },
    routes: [
      {
        path: '/cloud/networking/placeholder',
        sidebar: 'placeholder',
        name: 'placeholderRoute',
        exact: true,
        component: () => {
          const Section = createSectionComponent(
            t,
            `${t('Cloud')} / ${t('Networking')} / ${t('Placeholder')}`,
            'This is Placeholder'
          );
          return <Section />;
        },
      },
    ],
  };
};
```

## 与 AI 交流提示

当需要修改此模块时，可以向 AI 提供以下信息：

1. **当前架构**: 本 README 文档内容
2. **具体需求**: 如"添加新功能"、"修改现有功能"、"重构某个模块"等
3. **相关文件**: 提供需要修改的文件路径
4. **示例代码**: 如有参考代码，一并提供

### 常用提示词示例：

- "在 networking 模块下添加一个新功能，路径为 /cloud/networking/xxx，名称为 xxx"
- "修改 vpc.tsx 的组件实现，添加新的列配置"
- "为现有的 resource 功能添加详情页路由 /cloud/networking/resource/:name"
- "在 compute 模块中重构 cloudServers.tsx 的组件逻辑"

## 注意事项

1. **国际化**: 所有显示文本必须使用 `t()` 函数包裹
2. **路径一致性**: URL 路径与 sidebar name 需要保持一致
3. **图标**: 统一使用 Material Design Icons，格式为 `mdi:xxx`
4. **组件导入**: 组件动态导入使用 `require()`，避免循环依赖
5. **类型安全**: 所有导出函数应遵循 `RouteRegistration` 类型
6. **文件命名**: 使用驼峰命名法，与功能名称对应

## 维护记录

### 2025-02-13

- 初始架构搭建
- 从原始文件 `cloud copy.tsx` 拆分为模块化结构
- 创建 README 文档

### 2025-02-15

- 简化路由注册方式，移除 `createRouteRegistration` 和 `createMultiRouteRegistration`
- 使用直接返回配置对象的方式替代工厂函数
- 统一使用 `createSectionComponent` 作为默认显示组件
- 添加云管 BOSS 模块（基础网络、EIP 接入口、EIP 组）
