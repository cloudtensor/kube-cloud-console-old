# Kube-OVN 云资源管理插件需求文档

> **版本**: v1.0  
> **文档日期**: 2026-03-13  
> **文档状态**: 需求确认阶段  
> **适用范围**: 新插件项目开发的唯一依据

---

## 一、项目概述

### 1.1 项目背景

本项目是一个 Headlamp 插件，用于管理 Kubernetes 集群中的云网络相关 CRD 资源。项目整合了多个云原生网络组件：

- **Kube-OVN** (≥ 1.15): 基于 OVN 的 Kubernetes 网络组件，提供 VPC、子网、负载均衡、NAT 网关等功能
- **Multus CNI**: 多网络接口支持，允许 Pod 连接多个网络
- **Gateway API** (v1): Kubernetes 官方网关 API 标准，用于管理入口流量
- **Envoy Gateway**: 基于 Envoy 的网关实现，提供高性能的七层负载均衡

本插件旨在为运维人员提供友好的图形化界面，简化云网络资源的创建、查看、编辑和删除操作。

### 1.2 项目目标

1. **资源管理**: 提供完整的 CRUD 操作界面，管理云网络相关 CRD 资源
2. **用户友好**: 通过表单化输入替代 YAML 编辑，降低操作门槛
3. **插件集成**: 作为 Headlamp 插件运行，具备独立的导航系统和界面
4. **UI 现代化**: 采用 Ant Design 作为 UI 框架，提供一致的用户体验
5. **功能完整**: 覆盖网络、计算、存储、访问控制四大模块的所有资源管理需求

### 1.3 目标用户

- Kubernetes 集群运维人员
- 云平台管理员
- 网络工程师
- DevOps 工程师

### 1.4 技术栈要求

| 层级        | 技术选型                  |
| ----------- | ------------------------- |
| 前端框架    | React 18+                 |
| UI 组件库   | Ant Design 5.x            |
| 状态管理    | React Hooks / Context     |
| 路由管理    | React Router 6.x          |
| 国际化      | i18next                   |
| HTTP 客户端 | 内置 API Proxy (Headlamp) |
| 构建工具    | Vite / Webpack            |

### 1.5 插件运行与访问配置

#### 1.5.1 运行环境要求

本插件作为 Headlamp 插件运行，需要满足以下条件：

| 环境          | 版本要求 | 说明                         |
| ------------- | -------- | ---------------------------- |
| Headlamp      | ≥ 0.13.0 | Kubernetes Web UI            |
| Kubernetes    | ≥ 1.29   | 集群版本                     |
| Kube-OVN      | ≥ 1.15   | 网络组件                     |
| Multus CNI    | latest   | 多网络接口支持               |
| Gateway API   | v1       | Kubernetes 网关 API 标准 CRD |
| Envoy Gateway | latest   | Envoy 网关控制器             |
| Node.js       | ≥ 18.0   | 开发环境                     |

#### 1.5.2 核心依赖清单

| 依赖包                   | 版本    | 用途                      |
| ------------------------ | ------- | ------------------------- |
| @kinvolk/headlamp-plugin | ^0.13.1 | Headlamp 插件开发框架     |
| react                    | 18.x    | 前端框架（Headlamp 内置） |
| react-router-dom         | 6.x     | 路由管理（Headlamp 内置） |
| @mui/material            | 5.x     | Material UI（现有使用）   |
| antd                     | 5.x     | Ant Design（重构目标）    |
| @iconify/react           | latest  | 图标库                    |
| @dnd-kit/core            | ^6.3.1  | 拖拽功能                  |
| @dnd-kit/sortable        | ^10.0.0 | 排序拖拽                  |
| @dnd-kit/utilities       | ^3.2.2  | 拖拽工具                  |
| i18next                  | latest  | 国际化（Headlamp 内置）   |

#### 1.5.3 插件访问配置

插件作为 Headlamp 插件运行，通过以下路径访问：

**访问路径**: `/cloud-portal`

**导航结构**:

```
/cloud-portal                          → 云平台首页
/cloud-portal/networking               → 网络模块
/cloud-portal/networking/vpc           → VPC 列表
/cloud-portal/networking/subnet        → 子网列表
/cloud-portal/networking/routeTable    → 路由表
/cloud-portal/compute                  → 计算模块
/cloud-portal/compute/servers          → 云服务器
/cloud-portal/storage                  → 存储模块
/cloud-portal/accessControl            → 访问控制模块
```

**插件部署方式**:

1. 插件打包后放置于 Headlamp 插件目录
2. 启动 Headlamp 时自动加载插件
3. 访问 `/cloud-portal` 路径即可进入插件导航页面

**插件入口配置** (`src/index.tsx`):

```typescript
// 注册顶部栏组件初始化侧边栏
registerAppBarAction(<CloudComponent />);

// 侧边栏注册函数
cloudSidebar(t); // 注册所有导航菜单和路由
```

#### 1.5.4 插件开发命令

| 命令             | 说明                   |
| ---------------- | ---------------------- |
| npm start        | 启动开发服务器，热更新 |
| npm run build    | 构建生产版本           |
| npm run package  | 打包为 tarball         |
| npm run tsc      | TypeScript 类型检查    |
| npm run lint     | ESLint 代码检查        |
| npm run lint-fix | 自动修复 lint 问题     |
| npm run format   | Prettier 格式化        |
| npm run test     | 运行测试               |
| npm run i18n     | 提取国际化字符串       |

---

## 二、核心功能模块详细说明

### 2.1 导航系统

#### 2.1.1 功能描述

实现独立的多级导航菜单系统，支持侧边栏折叠、路由跳转、面包屑导航。

#### 2.1.2 导航结构

```
云平台 (Cloud)
├── 网络 (Networking)
│   ├── VPC 网络
│   ├── 私有网络
│   ├── 路由表
│   ├── 公网 IP
│   ├── 负载均衡器
│   ├── NAT 网关
│   ├── 子网 VIP
│   ├── Envoy 网关
│   ├── 边界路由器
│   ├── 网络流量镜像
│   └── 内网域名别名
├── 计算 (Compute)
│   ├── 云服务器
│   ├── 镜像
│   ├── SSH 密钥
│   ├── 设备
│   ├── 网卡
│   ├── 云标签
│   └── 后端服务器组
├── 存储 (Storage)
│   ├── 硬盘
│   ├── 备份
│   └── 共享存储
├── 访问控制 (Access Control)
│   ├── 安全组
│   └── 网络访问控制
└── BOSS 管理
    ├── 基础网络
    ├── EIP 组
    ├── EIP 接入点
    └── 测试功能
```

#### 2.1.3 用户场景

| 场景       | 描述                                         |
| ---------- | -------------------------------------------- |
| 导航跳转   | 用户点击侧边栏菜单项，跳转到对应资源列表页面 |
| 面包屑定位 | 用户通过面包屑了解当前位置，支持快速返回上级 |
| 菜单折叠   | 用户可折叠侧边栏以获得更大的内容显示区域     |

#### 2.1.4 交互流程

```
用户进入应用 → 显示首页仪表盘 → 点击侧边栏菜单 → 跳转资源列表页 → 点击资源行 → 进入详情页
```

---

### 2.2 网络模块 (Networking)

#### 2.2.1 VPC 网络

##### 功能描述

管理 VPC（虚拟私有云）网络资源，包括创建、删除、编辑、接入/离开外网等操作。

##### CRD 资源定义

| 属性     | 值                  |
| -------- | ------------------- |
| 资源名称 | `vpcs.kubeovn.io`   |
| API 版本 | `kubeovn.io/v1`     |
| 作用域   | Cluster（集群级别） |

##### 功能清单

| 功能     | 操作   | 说明                                        |
| -------- | ------ | ------------------------------------------- |
| 列表展示 | READ   | 展示所有 VPC 资源列表，支持分页、排序、筛选 |
| 创建 VPC | CREATE | 通过表单创建新的 VPC 网络                   |
| 删除 VPC | DELETE | 删除指定 VPC（需验证依赖关系）              |
| 编辑 VPC | UPDATE | 修改 VPC 名称、描述等属性                   |
| 接入外网 | UPDATE | 将 VPC 接入外部网络（EIP 组）               |
| 离开外网 | UPDATE | 将 VPC 从外部网络断开（需验证依赖）         |
| 查看详情 | READ   | 查看 VPC 详细信息及关联资源                 |

---

##### 列表展示字段

列表页仅显示以下字段：

| 字段路径                                     | 显示名称     | 说明               |
| -------------------------------------------- | ------------ | ------------------ |
| `.metadata.name`                             | 资源 ID      | 可点击跳转详情页   |
| `.metadata.annotations.cloudResName`         | 资源名称     | 用户定义的显示名称 |
| `.metadata.annotations.cloudResDesc`         | 资源描述     | 资源说明           |
| `.metadata.annotations.cloudVpcNetworkCidrs` | VPC 网段     | VPC 网络地址范围   |
| `.spec.extraExternalSubnets[0]`              | 外网子网     | 接入的外部子网名称 |
| `.status.vpcPeerings`                        | VPC 对等连接 | VPC 对等连接列表   |
| `.metadata.creationTimestamp`                | 创建时间     | 相对时间格式显示   |

---

##### 创建表单字段

创建 VPC 时需要设置的字段：

###### 用户填写字段

| 字段路径                                      | 显示名称 | 输入类型 | 必填 | 验证规则                           | 说明                   |
| --------------------------------------------- | -------- | -------- | ---- | ---------------------------------- | ---------------------- |
| `$.metadata.name`                             | 资源 ID  | text     | 是   | 前缀 `vpc-`，10-20 字符，字母数字- | 自动生成，用户可修改   |
| `$.metadata.annotations.cloudResName`         | 资源名称 | text     | 是   | 3-20 字符                          | 用户定义的显示名称     |
| `$.metadata.annotations.cloudVpcNetworkCidrs` | VPC 网段 | text     | 是   | CIDR 格式，如 192.168.0.0/16       | 默认值：192.168.0.0/16 |
| `$.metadata.annotations.cloudResDesc`         | 资源描述 | textarea | 否   | 最多 500 字符                      | 资源说明               |
| `$.spec.extraExternalSubnets[0]`              | 接入外网 | select   | 否   | -                                  | 从 EIP 组列表选择      |

###### 自动设置字段

| 字段路径                | 设置值                      | 说明                   |
| ----------------------- | --------------------------- | ---------------------- |
| `$.metadata.labels`     | `{"cloud.res.type": "vpc"}` | 资源类型标识，用于筛选 |
| `$.spec.enableExternal` | 根据外网选择自动设置        | 是否启用外网访问       |

---

##### 详情页展示

详情页分为多个信息区块：

###### 1. 基础信息

| 字段路径                                     | 显示名称 | 说明               |
| -------------------------------------------- | -------- | ------------------ |
| `.metadata.name`                             | 资源 ID  | VPC 唯一标识       |
| `.metadata.annotations.cloudResName`         | 资源名称 | 用户定义的显示名称 |
| `.metadata.annotations.cloudResDesc`         | 资源描述 | 资源说明           |
| `.metadata.annotations.cloudVpcNetworkCidrs` | VPC 网段 | VPC 网络地址范围   |
| `.metadata.creationTimestamp`                | 创建时间 | 资源创建时间       |
| `.status.standby`                            | 状态     | 是否处于待机状态   |

###### 2. 外网配置（接入外网信息）

当 VPC 已接入外网时，展示以下信息：

| 字段路径                        | 显示名称     | 说明                               |
| ------------------------------- | ------------ | ---------------------------------- |
| `.spec.enableExternal`          | 外网访问     | 是否已启用外网访问                 |
| `.spec.extraExternalSubnets[0]` | 外网子网     | 关联的外部子网名称                 |
| VPC EIP 名称                    | VPC EIP 名称 | 格式：`{vpcName}-{externalSubnet}` |
| EIP 地址                        | EIP 地址     | 从关联的 EIP 资源获取              |
| SNAT 规则数                     | SNAT 规则数  | 关联的 SNAT 规则数量               |
| DNAT 规则数                     | DNAT 规则数  | 关联的 DNAT 规则数量               |

**数据来源**：

- EIP 信息：查询 `ovn-eips.kubeovn.io`，名称为 `{vpcName}-{externalSubnet}`
- SNAT 规则：查询 `ovn-snat-rules.kubeovn.io`，标签选择器 `vpcLRPEip={vpcEipName}`
- DNAT 规则：查询 `ovn-dnat-rules.kubeovn.io`，标签选择器 `vpcLRPEip={vpcEipName}`

###### 3. 关联子网列表

展示 `.status.subnets` 中的所有子网，以表格形式呈现：

| 列名     | 数据来源               |
| -------- | ---------------------- |
| 子网名称 | `.status.subnets[]`    |
| CIDR     | 从对应 Subnet 资源获取 |
| 网关     | 从对应 Subnet 资源获取 |
| 可用 IP  | 从对应 Subnet 资源获取 |

###### 4. 路由表

展示 VPC 的静态路由规则，点击可跳转路由表详情页：

| 列名      | 数据来源                    |
| --------- | --------------------------- |
| 目标网段  | `.spec.staticRoutes[].cidr` |
| 下一跳 IP | `.staticRoutes[].nextHopIP` |
| 路由策略  | `.staticRoutes[].policy`    |

###### 5. 可用标签管理

展示和管理 VPC 下可用的业务标签，用于云服务器实例选择：

- 标签存储在 ConfigMap 中：`cloud.label.{vpcName}.{labelKey}={labelValue}`
- 支持添加、删除标签
- 创建云服务器时可选择这些标签

---

##### 删除验证规则

1. 检查是否有关联的子网（`.status.subnets`）
2. 检查是否已接入外网（`.spec.enableExternal` 和 `.spec.extraExternalSubnets`）
3. 如有依赖，显示具体依赖数量，阻止删除

##### 接入外网验证规则

1. 检查是否已接入外网
2. 如已接入，提示错误信息

##### 离开外网验证规则

1. 检查是否已接入外网
2. 检查是否有 DNAT 规则依赖
3. 检查是否有 SNAT 规则依赖
4. 检查是否有 EIP 绑定（排除 VPC 自身的 EIP）
5. 如有依赖，显示具体依赖数量，阻止操作

##### 详情页结构

```
┌─────────────────────────────────────────────────────────────────────┐
│                           VPC 详情页                                 │
├─────────────────────────────────────────────────────────────────────┤
│  【基础信息卡片】                                                    │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ 资源 ID: vpc-xxxxx          资源名称: 生产环境 VPC              ││
│  │ VPC 网段: 192.168.0.0/16    资源描述: 用于生产环境的 VPC        ││
│  │ 创建时间: 2024-01-01 10:00  状态: 正常运行                      ││
│  └─────────────────────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────────────────────┤
│  【接入外网信息】（仅当已接入外网时显示）                            │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ 外网子网: join-subnet         VPC EIP 名称: vpc-xxx-join-subnet ││
│  │ EIP 地址: 10.0.0.100          SNAT 规则数: 2                    ││
│  │ DNAT 规则数: 3                                                 ││
│  └─────────────────────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────────────────────┤
│  【关联子网】                                                        │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ 子网名称        │ CIDR              │ 网关          │ 可用 IP  ││
│  │ subnet-web      │ 192.168.1.0/24    │ 192.168.1.1   │ 250      ││
│  │ subnet-db       │ 192.168.2.0/24    │ 192.168.2.1   │ 200      ││
│  └─────────────────────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────────────────────┤
│  【路由表】                                                          │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ 目标网段          │ 下一跳 IP      │ 路由策略     │ 操作       ││
│  │ 10.0.0.0/8        │ 192.168.1.254  │ policyDst    │ 编辑/删除  ││
│  └─────────────────────────────────────────────────────────────────┘│
├─────────────────────────────────────────────────────────────────────┤
│  【可用标签管理】                                                    │
│  ┌─────────────────────────────────────────────────────────────────┐│
│  │ 标签键          │ 标签值          │ 操作                        ││
│  │ app             │ web             │ 编辑/删除                   ││
│  │ environment     │ production      │ 编辑/删除                   ││
│  │ [+ 添加标签]                                                     ││
│  └─────────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────┘
```

---

#### 2.2.2 私有网络（子网）

##### 功能描述

管理 VPC 下的子网资源，支持创建、删除、编辑、配置 LB 入口等操作。

##### CRD 资源

- **资源名称**: `subnets.kubeovn.io`
- **API 版本**: `kubeovn.io/v1`

##### 功能清单

| 功能         | 操作   | 说明                                   |
| ------------ | ------ | -------------------------------------- |
| 列表展示     | READ   | 展示所有子网资源列表                   |
| 创建子网     | CREATE | 通过表单创建新的子网                   |
| 编辑子网     | UPDATE | 修改子网名称、描述等属性               |
| 配置 LB 入口 | CREATE | 为子网配置负载均衡入口（创建相关资源） |
| 删除 LB 入口 | DELETE | 删除子网的负载均衡入口及相关资源       |
| 删除子网     | DELETE | 删除指定子网（需验证 IP 使用情况）     |
| 查看详情     | READ   | 查看子网详细信息及关联实例             |

##### 列表展示字段

| 字段路径                              | 显示名称       | 说明                         |
| ------------------------------------- | -------------- | ---------------------------- |
| `.metadata.name`                      | 资源 ID        | 可点击跳转详情页             |
| `.metadata.annotations.cloudResName`  | 资源名称       | 用户定义的显示名称           |
| `.metadata.annotations.cloudResDesc`  | 资源描述       | 资源说明                     |
| `.spec.vpc`                           | 所属 VPC       | 可点击跳转 VPC 详情页        |
| `.spec.cidrBlock`                     | 子网网段       | CIDR 格式                    |
| `.spec.gateway`                       | 网关地址       | 子网网关 IP                  |
| `.status.v4usingIPs`                  | 已用 IP 数     | 当前使用的 IP 数量           |
| `.status.v4availableIPs`              | 可用 IP 数     | 剩余可用 IP 数量             |
| `.metadata.annotations.envoyGWStatus` | Envoy 网关状态 | available/disabled/unhealthy |
| `.metadata.creationTimestamp`         | 创建时间       | 相对时间格式显示             |

---

##### 创建表单字段

###### 用户填写字段

| 字段路径                              | 显示名称 | 输入类型 | 必填 | 验证规则                              | 说明                 |
| ------------------------------------- | -------- | -------- | ---- | ------------------------------------- | -------------------- |
| `$.metadata.name`                     | 资源 ID  | text     | 是   | 前缀 `subnet-`，10-20 字符，字母数字- | 自动生成，用户可修改 |
| `$.spec.vpc`                          | 所属 VPC | select   | 是   | -                                     | 从 VPC 列表选择      |
| `$.metadata.annotations.cloudResName` | 资源名称 | text     | 是   | 3-20 字符                             | 用户定义的显示名称   |
| `$.spec.cidrBlock`                    | 子网网段 | text     | 是   | CIDR 格式，如 192.168.1.0/24          | 子网网络地址范围     |
| `$.spec.gateway`                      | 网关地址 | text     | 是   | IP 格式，如 192.168.1.1               | 子网网关 IP          |
| `$.metadata.annotations.cloudResDesc` | 资源描述 | textarea | 否   | 最多 500 字符                         | 资源说明             |

###### 自动设置字段

| 字段路径                             | 设置值                               | 说明            |
| ------------------------------------ | ------------------------------------ | --------------- |
| `$.apiVersion`                       | `kubeovn.io/v1`                      | API 版本        |
| `$.kind`                             | `Subnet`                             | 资源类型        |
| `$.metadata.labels.[cloud.res.type]` | `subnet`                             | 资源类型标识    |
| `$.metadata.labels.[vpc-subnet]`     | `{vpcName}`                          | 关联的 VPC 名称 |
| `$.spec.provider`                    | `{vpcName}-{subnetName}.default.ovn` | 网络提供者      |

---

##### 详情页展示

###### 1. 基础信息

| 字段路径                             | 显示名称   | 说明               |
| ------------------------------------ | ---------- | ------------------ |
| `.metadata.name`                     | 资源 ID    | 子网唯一标识       |
| `.metadata.annotations.cloudResName` | 资源名称   | 用户定义的显示名称 |
| `.metadata.annotations.cloudResDesc` | 资源描述   | 资源说明           |
| `.metadata.creationTimestamp`        | 创建时间   | 资源创建时间       |
| `.spec.vpc`                          | VPC 网络   | 所属 VPC 名称      |
| `.spec.cidrBlock`                    | 子网网段   | 子网网络地址范围   |
| `.spec.gateway`                      | 网关地址   | 子网网关 IP        |
| `.status.v4availableIPs`             | 可用 IP 数 | 剩余可用 IP 数量   |
| `.status.v4usingIPs`                 | 已用 IP 数 | 当前使用的 IP 数量 |

###### 2. 关联实例列表

展示子网下的云服务器实例：

| 列名     | 数据来源                  |
| -------- | ------------------------- |
| 实例 ID  | 实例资源 `.metadata.name` |
| 实例名称 | 实例资源 annotations      |
| 实例状态 | 实例资源 `.status.phase`  |
| IP 地址  | 实例网络接口信息          |

---

##### 删除验证规则

- 检查 `.status.v4usingIPs` 是否为 0
- 如有 IP 在使用，阻止删除并提示："子网正在使用中，无法删除"

---

##### Envoy 网关状态计算

通过检查以下资源判断状态：

| 资源类型                                         | 检查条件                          |
| ------------------------------------------------ | --------------------------------- |
| `gatewayclasses.gateway.networking.k8s.io`       | 名称匹配 `{vpcName}-{subnetName}` |
| `envoyproxies.gateway.envoyproxy.io`             | 名称匹配 `{vpcName}-{subnetName}` |
| `network-attachment-definitions.k8s.cni.cncf.io` | 名称匹配 `{vpcName}-{subnetName}` |

状态值：

| 状态        | 条件         | 说明                |
| ----------- | ------------ | ------------------- |
| `available` | 三者都存在   | LB 入口已配置且正常 |
| `disabled`  | 三者都不存在 | LB 入口未配置       |
| `unhealthy` | 部分存在     | LB 入口配置不完整   |

---

##### 配置 LB 入口

创建以下资源：

1. **NetworkAttachmentDefinition** (`k8s.cni.cncf.io/v1`)

   - 名称: `{vpcName}-{subnetName}`
   - 命名空间: `default`
   - 配置: kube-ovn CNI 插件

2. **EnvoyProxy** (`gateway.envoyproxy.io/v1alpha1`)

   - 名称: `{vpcName}-{subnetName}`
   - 命名空间: `default`
   - 配置: Envoy 代理部署，包含网络注解和路由配置

3. **GatewayClass** (`gateway.networking.k8s.io/v1`)
   - 名称: `{vpcName}-{subnetName}`
   - 配置: 使用上述 EnvoyProxy

##### 删除 LB 入口

删除上述三个资源（NetworkAttachmentDefinition、EnvoyProxy、GatewayClass）。

---

#### 2.2.3 公网 IP（EIP）

##### 功能描述

管理公网 IP 资源，支持创建、绑定、解绑、删除等操作。EIP 资源由两部分组成：

- `ovn-eips.kubeovn.io`: EIP 基础资源
- `ovn-fips.kubeovn.io`: 浮动 IP 资源（绑定关系）

##### CRD 资源

- **主资源**: `ovn-eips.kubeovn.io`
- **关联资源**: `ovn-fips.kubeovn.io`（浮动 IP，用于绑定关系）
- **关联资源**: `ips.kubeovn.io`（IP 资源，用于获取绑定 IP 地址）

##### 功能清单

| 功能     | 操作   | 说明                                     |
| -------- | ------ | ---------------------------------------- |
| 列表展示 | READ   | 展示所有 EIP 资源列表（合并 EIP 和 FIP） |
| 创建 EIP | CREATE | 创建新的公网 IP                          |
| 绑定 EIP | CREATE | 创建 FIP 资源，将 EIP 绑定到云服务器     |
| 解绑 EIP | DELETE | 删除 FIP 资源，解除 EIP 与云服务器的绑定 |
| 删除 EIP | DELETE | 删除公网 IP（需先解绑）                  |
| 查看详情 | READ   | 查看 EIP 详细信息及绑定关系              |

##### 列表展示字段

| 字段路径                             | 显示名称 | 说明                |
| ------------------------------------ | -------- | ------------------- |
| `.metadata.name`                     | 资源 ID  | 可点击跳转详情页    |
| `.metadata.annotations.cloudResName` | 资源名称 | 用户定义的显示名称  |
| `.metadata.annotations.cloudResDesc` | 资源描述 | 资源说明            |
| `.spec.externalSubnet`               | EIP 组   | 所属 EIP 组名称     |
| `.spec.v4Ip`                         | EIP 地址 | 公网 IP 地址        |
| `.spec.type`                         | EIP 类型 | lrp/lsp/nat         |
| `.spec.status`                       | 状态     | available/binde     |
| `.spec.vpc`                          | 绑定 VPC | 已绑定时的 VPC 名称 |
| `.spec.ipName`                       | 云服务器 | 已绑定的云服务器 ID |
| `.metadata.creationTimestamp`        | 创建时间 | 相对时间格式显示    |

---

##### 创建表单字段

###### 用户填写字段

| 字段路径                              | 显示名称 | 输入类型 | 必填 | 验证规则                           | 说明                 |
| ------------------------------------- | -------- | -------- | ---- | ---------------------------------- | -------------------- |
| `$.metadata.name`                     | 资源 ID  | text     | 是   | 前缀 `eip-`，10-20 字符，字母数字- | 自动生成，用户可修改 |
| `$.spec.externalSubnet`               | EIP 组   | select   | 是   | -                                  | 从 EIP 组列表选择    |
| `$.metadata.annotations.cloudResName` | 资源名称 | text     | 是   | 3-20 字符                          | 用户定义的显示名称   |
| `$.metadata.annotations.cloudResDesc` | 资源描述 | textarea | 否   | 最多 500 字符                      | 资源说明             |
| `$.spec.v4Ip`                         | EIP 地址 | text     | 否   | IP 格式                            | 可选，指定 IP 地址   |
| `$.spec.macAddress`                   | MAC 地址 | text     | 否   | MAC 格式                           | 可选，指定 MAC 地址  |

###### 自动设置字段

| 字段路径       | 设置值          | 说明     |
| -------------- | --------------- | -------- |
| `$.apiVersion` | `kubeovn.io/v1` | API 版本 |
| `$.kind`       | `OvnEip`        | 资源类型 |
| `$.spec.type`  | `nat`           | EIP 类型 |

---

##### 绑定 EIP 表单字段

绑定 EIP 时创建 `ovn-fips.kubeovn.io` 资源：

| 字段路径                | 显示名称 | 输入类型    | 必填 | 说明                         |
| ----------------------- | -------- | ----------- | ---- | ---------------------------- |
| `$.spec.vpc`            | VPC 网络 | selectFetch | 是   | 从已接入外网的 VPC 列表选择  |
| `$.subnet.ignoredValue` | 私有网络 | selectFetch | 是   | 从所选 VPC 的子网列表选择    |
| `$.spec.ipName`         | 云服务器 | selectFetch | 是   | 从所选子网的 IP 资源列表选择 |

###### 自动设置字段

| 字段路径          | 设置值          | 说明                |
| ----------------- | --------------- | ------------------- |
| `$.apiVersion`    | `kubeovn.io/v1` | API 版本            |
| `$.kind`          | `OvnFip`        | 资源类型            |
| `$.metadata.name` | EIP 名称        | 与 EIP 资源名称相同 |
| `$.spec.ovnEip`   | EIP 名称        | 关联的 EIP 资源名称 |

###### 数据获取逻辑

1. **VPC 列表**: 查询 `vpcs.kubeovn.io`，标签选择器 `extraExternalSubnet={eipExternalSubnet}`
2. **子网列表**: 查询 `subnets.kubeovn.io`，标签选择器 `vpc-subnet={vpcName}`
3. **IP 列表**: 查询 `ips.kubeovn.io`，标签选择器 `ovn.kubernetes.io/subnet in ({subnetName})`

---

##### 详情页展示

###### 1. 基础信息

| 字段路径                             | 显示名称 | 说明               |
| ------------------------------------ | -------- | ------------------ |
| `.metadata.name`                     | 资源 ID  | EIP 唯一标识       |
| `.metadata.annotations.cloudResName` | 资源名称 | 用户定义的显示名称 |
| `.metadata.creationTimestamp`        | 创建时间 | 资源创建时间       |
| `.spec.externalSubnet`               | EIP 组   | 所属 EIP 组名称    |
| `.spec.v4Ip`                         | EIP 地址 | 公网 IP 地址       |
| `.spec.macAddress`                   | MAC 地址 | MAC 地址           |

###### 2. 绑定信息

| 字段路径       | 显示名称     | 说明                       |
| -------------- | ------------ | -------------------------- |
| `.spec.vpc`    | 绑定 VPC     | 可点击跳转 VPC 详情页      |
| `.spec.ipName` | 绑定云服务器 | 可点击跳转云服务器详情页   |
| IP 地址        | 绑定私有 IP  | 从 IP 资源获取实际 IP 地址 |

---

##### 状态定义

| 状态值      | 显示颜色 | 说明         |
| ----------- | -------- | ------------ |
| `available` | 绿色     | 可用，未绑定 |
| `binded`    | 蓝色     | 已绑定       |

##### 删除验证规则

- 检查是否已绑定（`.spec.status` 是否为 `binded`）
- 如已绑定，需先解绑才能删除

---

#### 2.2.4 负载均衡器

##### 功能描述

管理负载均衡器及端口转发规则。负载均衡器使用 VIP（虚拟 IP）作为入口，将流量转发到后端云服务器。

##### CRD 资源

- **资源名称**: `switch-lb-rules.kubeovn.io`
- **API 版本**: `kubeovn.io/v1`
- **关联资源**: `vips.kubeovn.io`（VIP 资源）

##### 功能清单

| 功能     | 操作   | 说明                       |
| -------- | ------ | -------------------------- |
| 列表展示 | READ   | 展示所有负载均衡器列表     |
| 创建 LB  | CREATE | 创建新的负载均衡器         |
| 删除 LB  | DELETE | 删除负载均衡器             |
| 添加端口 | CREATE | 添加端口转发规则           |
| 删除端口 | DELETE | 删除端口转发规则           |
| 查看详情 | READ   | 查看 LB 详细信息及端口列表 |

##### 列表展示字段

| 字段路径                             | 显示名称   | 说明               |
| ------------------------------------ | ---------- | ------------------ |
| `.metadata.name`                     | 资源 ID    | 可点击跳转详情页   |
| `.metadata.annotations.cloudResName` | 资源名称   | 用户定义的显示名称 |
| `.metadata.annotations.cloudResDesc` | 资源描述   | 资源说明           |
| `.spec.vip`                          | VIP        | 虚拟 IP 地址       |
| `.spec.selector[0]`                  | 选择器标签 | 后端服务器选择标签 |
| `.metadata.creationTimestamp`        | 创建时间   | 相对时间格式显示   |

---

##### 创建表单字段

###### 用户填写字段

| 字段路径                              | 显示名称   | 输入类型    | 必填 | 验证规则                          | 说明                   |
| ------------------------------------- | ---------- | ----------- | ---- | --------------------------------- | ---------------------- |
| `$.metadata.name`                     | 资源 ID    | text        | 是   | 前缀 `lb-`，10-20 字符，字母数字- | 自动生成，用户可修改   |
| `$.metadata.annotations.cloudResName` | 资源名称   | text        | 是   | 3-20 字符                         | 用户定义的显示名称     |
| `$.metadata.annotations.cloudResDesc` | 资源描述   | textarea    | 否   | 最多 500 字符                     | 资源说明               |
| `$.spec.vpc.ignoredValue`             | VPC 网络   | selectFetch | 是   | -                                 | 从 VPC 列表选择        |
| `$.spec.selector[0]`                  | 选择器标签 | selectFetch | 是   | -                                 | 从 VPC 可用标签选择    |
| `$.spec.vip`                          | VIP        | selectFetch | 是   | -                                 | 从 VPC 的 VIP 列表选择 |

###### 自动设置字段

| 字段路径                             | 设置值          | 说明            |
| ------------------------------------ | --------------- | --------------- |
| `$.apiVersion`                       | `kubeovn.io/v1` | API 版本        |
| `$.kind`                             | `SwitchLBRule`  | 资源类型        |
| `$.metadata.labels.[cloud.res.type]` | `lb`            | 资源类型标识    |
| `$.metadata.labels.[vpc-res]`        | `{vpcName}`     | 关联的 VPC 名称 |
| `$.spec.sessionAffinity`             | `ClientIP`      | 会话亲和性      |
| `$.spec.namespace`                   | `default`       | 命名空间        |

###### 数据获取逻辑

1. **VPC 列表**: 查询 `vpcs.kubeovn.io`，标签选择器 `cloud.res.type=vpc`
2. **VIP 列表**: 查询 `vips.kubeovn.io`，标签选择器 `vpc-res={vpcName}`
3. **标签列表**: 从 ConfigMap 获取 VPC 可用标签

---

##### 详情页展示（端口规则管理）

###### 端口规则列表

| 字段路径           | 显示名称 | 说明           |
| ------------------ | -------- | -------------- |
| `.spec.name`       | 端口名称 | 自动生成       |
| `.spec.port`       | 监听端口 | VIP 监听的端口 |
| `.spec.targetPort` | 目标端口 | 后端服务器端口 |
| `.spec.protocol`   | 协议     | TCP/UDP        |
| `.spec.status`     | 状态     | 端口规则状态   |

###### 添加端口规则字段

| 字段     | 输入类型 | 必填 | 验证规则 | 说明           |
| -------- | -------- | ---- | -------- | -------------- |
| 监听端口 | text     | 是   | 1-65535  | VIP 监听的端口 |
| 目标端口 | text     | 是   | 1-65535  | 后端服务器端口 |
| 协议     | select   | 是   | TCP/UDP  | 默认 TCP       |

###### 端口规则状态

| 状态值      | 显示颜色 | 说明       |
| ----------- | -------- | ---------- |
| `new`       | 绿色     | 新增待保存 |
| `available` | 蓝色     | 已生效     |
| `modified`  | 黄色     | 已修改     |
| `deleted`   | 红色     | 待删除     |

---

#### 2.2.5 NAT 网关

##### 功能描述

管理 VPC 的 NAT 规则，包括 SNAT（源地址转换）和 DNAT（目的地址转换）。NAT 规则基于 VPC 的外网接入能力，使用 VPC EIP 进行地址转换。

##### CRD 资源

- **SNAT**: `ovn-snat-rules.kubeovn.io`
- **DNAT**: `ovn-dnat-rules.kubeovn.io`
- **关联资源**: VPC EIP（`{vpcName}-{externalSubnet}`）

##### 功能清单

| 功能       | 操作   | 说明                        |
| ---------- | ------ | --------------------------- |
| NAT 表展示 | READ   | 展示已接入外网的 VPC NAT 表 |
| 创建 SNAT  | CREATE | 创建 SNAT 规则              |
| 删除 SNAT  | DELETE | 删除 SNAT 规则              |
| 创建 DNAT  | CREATE | 创建 DNAT 规则              |
| 删除 DNAT  | DELETE | 删除 DNAT 规则              |

##### NAT 表列表展示字段

| 字段路径         | 显示名称    | 说明                     |
| ---------------- | ----------- | ------------------------ |
| `.metadata.name` | VPC 名称    | 可点击跳转 VPC 详情页    |
| SNAT 表          | SNAT 规则数 | 可点击查看 SNAT 规则列表 |
| DNAT 表          | DNAT 规则数 | 可点击查看 DNAT 规则列表 |

**筛选条件**: 仅显示已接入外网的 VPC（`spec.enableExternal=true` 且 `spec.extraExternalSubnets` 不为空）

---

##### SNAT 规则

###### 列表展示字段

| 字段路径                      | 显示名称 | 说明              |
| ----------------------------- | -------- | ----------------- |
| `.metadata.name`              | 资源 ID  | SNAT 规则唯一标识 |
| `.spec.vpcSubnet`             | 子网     | 进行 NAT 的子网   |
| `.spec.vpc`                   | VPC      | 所属 VPC 名称     |
| `.spec.v4IpCidr`              | IP/CIDR  | 进行 NAT 的网段   |
| `.metadata.creationTimestamp` | 创建时间 | 相对时间格式显示  |

###### 创建表单字段

| 字段路径                              | 显示名称 | 输入类型 | 必填 | 验证规则                 | 说明                 |
| ------------------------------------- | -------- | -------- | ---- | ------------------------ | -------------------- |
| `$.metadata.name`                     | 资源 ID  | text     | 是   | 前缀 `snat-`，10-20 字符 | 自动生成，用户可修改 |
| `$.metadata.annotations.cloudResName` | 资源名称 | text     | 是   | 3-20 字符                | 用户定义的显示名称   |
| `$.spec.vpcSubnet`                    | 子网     | select   | 否   | -                        | 从 VPC 子网列表选择  |
| `$.spec.v4IpCidr`                     | IP/CIDR  | text     | 否   | IPv4 或 CIDR 格式        | 与子网二选一         |

###### 自动设置字段

| 字段路径                      | 设置值          | 说明                               |
| ----------------------------- | --------------- | ---------------------------------- |
| `$.apiVersion`                | `kubeovn.io/v1` | API 版本                           |
| `$.kind`                      | `OvnSnatRule`   | 资源类型                           |
| `$.metadata.labels.vpcLRPEip` | VPC EIP 名称    | 格式：`{vpcName}-{externalSubnet}` |
| `$.spec.ovnEip`               | VPC EIP 名称    | 关联的 VPC EIP                     |
| `$.spec.vpc`                  | VPC 名称        | 所属 VPC                           |

###### 数据获取逻辑

- **子网列表**: 查询 `subnets.kubeovn.io`，标签选择器 `cloud-vpc-name={vpcName}`
- **标签选择器**: `vpcLRPEip={vpcEipName}`

---

##### DNAT 规则

###### 列表展示字段

| 字段路径                             | 显示名称 | 说明               |
| ------------------------------------ | -------- | ------------------ |
| `.metadata.name`                     | 资源 ID  | DNAT 规则唯一标识  |
| `.metadata.annotations.cloudResName` | 资源名称 | 用户定义的显示名称 |
| `.spec.protocol`                     | 协议     | TCP/UDP            |
| `.spec.internalPort`                 | 内部端口 | 后端服务器端口     |
| `.spec.externalPort`                 | 外部端口 | EIP 监听端口       |
| `.spec.vpc`                          | VPC      | 所属 VPC 名称      |
| `.spec.v4Ip`                         | 内网 IP  | 后端服务器 IP      |
| `.metadata.creationTimestamp`        | 创建时间 | 相对时间格式显示   |

###### 创建表单字段

| 字段路径                              | 显示名称 | 输入类型 | 必填 | 验证规则                 | 说明                 |
| ------------------------------------- | -------- | -------- | ---- | ------------------------ | -------------------- |
| `$.metadata.name`                     | 资源 ID  | text     | 是   | 前缀 `dnat-`，10-20 字符 | 自动生成，用户可修改 |
| `$.metadata.annotations.cloudResName` | 资源名称 | text     | 是   | 3-20 字符                | 用户定义的显示名称   |
| `$.spec.vpcSubnet.ignoredValue`       | 子网     | select   | 否   | -                        | 从 VPC 子网列表选择  |
| `$.spec.v4Ip`                         | 内网 IP  | text     | 是   | IPv4 格式                | 后端服务器 IP        |
| `$.spec.protocol`                     | 协议     | select   | 是   | TCP/UDP                  | 默认 TCP             |
| `$.spec.internalPort`                 | 内部端口 | text     | 是   | 1-65535                  | 后端服务器端口       |
| `$.spec.externalPort`                 | 外部端口 | text     | 是   | 1-65535                  | EIP 监听端口         |

###### 自动设置字段

| 字段路径                      | 设置值          | 说明                               |
| ----------------------------- | --------------- | ---------------------------------- |
| `$.apiVersion`                | `kubeovn.io/v1` | API 版本                           |
| `$.kind`                      | `OvnDnatRule`   | 资源类型                           |
| `$.metadata.labels.vpcLRPEip` | VPC EIP 名称    | 格式：`{vpcName}-{externalSubnet}` |
| `$.spec.ovnEip`               | VPC EIP 名称    | 关联的 VPC EIP                     |
| `$.spec.vpc`                  | VPC 名称        | 所属 VPC                           |

###### 数据获取逻辑

- **子网列表**: 查询 `subnets.kubeovn.io`，标签选择器 `cloud-vpc-name={vpcName}`
- **协议选项**: `{ tcp: 'TCP', udp: 'UDP' }`
- **标签选择器**: `vpcLRPEip={vpcEipName}`

---

#### 2.2.6 路由表

##### 功能描述

管理 VPC 的静态路由规则。**重要说明**：路由表不是独立的 Kubernetes CRD 资源，而是 VPC 资源中 `spec.staticRoutes` 字段的虚拟化展示。每条路由规则被虚拟为一个独立的 Kubernetes 对象进行管理，最终通过 VPC 的 patch 操作使配置生效。

##### 数据来源与存储机制

| 层级     | 说明                                                           |
| -------- | -------------------------------------------------------------- |
| 数据来源 | VPC 资源的 `spec.staticRoutes` 数组字段                        |
| 存储位置 | 数据实际存储在 VPC CRD 中，非独立资源                          |
| 虚拟对象 | 每条路由规则被虚拟为 `CloudRoute` KubeObject                   |
| 生效方式 | 修改后通过 `vpc.patch({ spec: { staticRoutes: [...] } })` 生效 |

##### 虚拟对象数据结构

```typescript
// 路由规则虚拟对象模板
interface CloudRouteInterface {
  apiVersion: 'kubeovn.io/v1';
  kind: 'RouteRule';
  metadata: {
    name: string; // 格式: {vpcName}-{index}
    uuid: string; // 格式: {vpcName}-uuid-{index}
    namespace: 'default';
  };
  spec: {
    policy: 'policyDst' | 'policySrc'; // 路由策略
    cidr: string; // 目标网段 CIDR
    nextHopIP: string; // 下一跳 IP 地址
    forVpc: string; // 所属 VPC 名称
    status: RouteStatus; // 规则状态
  };
}
```

##### CRD 资源

- **主资源**: `vpcs.kubeovn.io`
- **数据路径**: `.spec.staticRoutes`
- **虚拟对象**: `RouteRule` (前端虚拟，非真实 CRD)

##### 功能清单

| 功能     | 操作   | 说明                                  |
| -------- | ------ | ------------------------------------- |
| 列表展示 | READ   | 展示 VPC 的所有静态路由规则           |
| 添加规则 | CREATE | 添加新路由规则，标记为 `new` 状态     |
| 删除规则 | DELETE | 标记规则为 `deleted` 状态             |
| 批量删除 | DELETE | 批量标记多条规则为删除状态            |
| 应用变更 | UPDATE | 将变更应用到 VPC 的 staticRoutes 字段 |
| 查看详情 | READ   | 查看路由规则详细信息                  |

##### 路由规则字段定义

```json
{
  "fields": [
    {
      "id": "$.spec.policy",
      "label": "路由策略",
      "type": "select",
      "required": true,
      "options": ["policyDst", "policySrc"],
      "description": "目标路由/源路由"
    },
    {
      "id": "$.spec.cidr",
      "label": "目标网段",
      "type": "text",
      "required": true,
      "validation": {
        "pattern": "^(\\d{1,3}\\.){3}\\d{1,3}/\\d{1,2}$"
      },
      "description": "匹配的目标网段，如 192.168.1.0/24"
    },
    {
      "id": "$.spec.nextHopIP",
      "label": "下一跳 IP",
      "type": "text",
      "required": true,
      "validation": {
        "pattern": "^(\\d{1,3}\\.){3}\\d{1,3}$"
      },
      "description": "路由下一跳地址，如 192.168.1.1"
    },
    {
      "id": "$.spec.forVpc",
      "label": "所属 VPC",
      "type": "hidden",
      "required": true,
      "autoFill": true,
      "description": "关联的 VPC"
    }
  ]
}
```

##### 路由规则状态

| 状态值      | 显示颜色 | 说明                   |
| ----------- | -------- | ---------------------- |
| `new`       | 绿色     | 新增规则，待保存       |
| `available` | 蓝色     | 已生效规则             |
| `modified`  | 橙色     | 已修改规则             |
| `deleted`   | 红色     | 待删除规则，保存后移除 |

##### 操作流程

```
┌─────────────────────────────────────────────────────────────┐
│                    路由表操作流程                            │
├─────────────────────────────────────────────────────────────┤
│  1. 用户进入 VPC 路由表详情页                                │
│     ↓                                                       │
│  2. 从 VPC.spec.staticRoutes 提取路由规则                   │
│     ↓                                                       │
│  3. 为每条规则创建虚拟 CloudRoute 对象                       │
│     ↓                                                       │
│  4. 用户添加/删除/修改规则                                   │
│     ↓                                                       │
│  5. 规则状态变更 (new/deleted/modified)                      │
│     ↓                                                       │
│  6. 用户点击"应用"按钮                                       │
│     ↓                                                       │
│  7. 过滤非 deleted 状态的规则                                │
│     ↓                                                       │
│  8. 调用 vpc.patch({ spec: { staticRoutes: [...] } })       │
│     ↓                                                       │
│  9. 配置生效，刷新列表                                       │
└─────────────────────────────────────────────────────────────┘
```

##### 列表展示列

| 列名      | 数据路径          | 说明          |
| --------- | ----------------- | ------------- |
| 所属 VPC  | `.metadata.name`  | VPC 名称链接  |
| 路由 ID   | `.metadata.name`  | 虚拟规则 ID   |
| 目标网段  | `.spec.cidr`      | CIDR 格式     |
| 下一跳 IP | `.spec.nextHopIP` | IP 地址       |
| 路由策略  | `.spec.policy`    | policyDst/Src |
| 状态      | `.spec.status`    | 规则状态      |
| 创建时间  | VPC 创建时间      | 继承自 VPC    |

##### 关键代码逻辑

```typescript
// 从 VPC 提取路由规则列表
function getRoutes(vpcItem, changeDataFn) {
  const routeList = vpcItem.spec?.staticRoutes || [];
  return routeList.map((route, index) => {
    const routeObj = new CloudRoute({
      metadata: { name: `${vpcName}-${index}` },
      spec: { ...route, status: 'available', forVpc: vpcName },
    });
    routeObj.changeDataFn = changeDataFn; // 绑定状态更新函数
    return routeObj;
  });
}

// 应用变更到 VPC
function vpcRoutesPath(vpcItem, routeItems) {
  const staticRoutes = routeItems
    .filter(r => r.spec.status !== 'deleted')
    .map(r => ({
      cidr: r.spec.cidr,
      nextHopIP: r.spec.nextHopIP,
      policy: r.spec.policy,
    }));
  return vpcItem.patch({ spec: { staticRoutes } });
}
```

##### 用户场景

| 场景         | 操作步骤                                        |
| ------------ | ----------------------------------------------- |
| 添加路由规则 | 点击"添加规则" → 填写表单 → 确认 → 点击"应用"   |
| 删除路由规则 | 选择规则 → 点击删除 → 确认 → 点击"应用"         |
| 批量删除     | 勾选多条规则 → 点击批量删除 → 确认 → 点击"应用" |
| 查看路由表   | 从 VPC 列表点击"路由表"链接 → 进入路由规则列表  |

---

#### 2.2.7 子网 VIP

##### 功能描述

管理子网中的虚拟 IP（VIP）资源。VIP 是一个浮动 IP 地址，可以在子网内动态分配，主要用于负载均衡器的入口地址，也可以用于其他需要固定 IP 的场景。

**核心功能**:

- 在指定子网中创建虚拟 IP
- 查看 VIP 的分配情况
- 将 VIP 用于负载均衡器或其他服务

##### CRD 资源定义

| 属性     | 值                  |
| -------- | ------------------- |
| 资源名称 | `vips.kubeovn.io`   |
| API 版本 | `kubeovn.io/v1`     |
| 作用域   | Cluster（集群级别） |

##### 功能清单

| 功能     | 操作   | 说明                         |
| -------- | ------ | ---------------------------- |
| 列表展示 | READ   | 展示所有 VIP 资源列表        |
| 创建 VIP | CREATE | 在指定子网中创建新的虚拟 IP  |
| 删除 VIP | DELETE | 删除 VIP（需验证是否被使用） |
| 查看详情 | READ   | 查看 VIP 详细信息及使用情况  |

---

##### 列表展示字段

| 字段路径                             | 显示名称 | 说明                  |
| ------------------------------------ | -------- | --------------------- |
| `.metadata.name`                     | 资源 ID  | 可点击跳转详情页      |
| `.metadata.annotations.cloudResName` | 资源名称 | 用户定义的显示名称    |
| `.metadata.annotations.cloudResDesc` | 资源描述 | 资源说明              |
| `.spec.vpc`                          | 所属 VPC | 可点击跳转 VPC 详情页 |
| `.spec.subnet`                       | 所属子网 | 可点击跳转子网详情页  |
| `.spec.v4ip`                         | VIP 地址 | 虚拟 IP 地址          |
| `.spec.macAddress`                   | MAC 地址 | 分配的 MAC 地址       |
| `.metadata.creationTimestamp`        | 创建时间 | 相对时间格式显示      |

---

##### 创建表单字段

###### 用户填写字段

| 字段路径                              | 显示名称 | 输入类型    | 必填 | 验证规则                           | 说明                  |
| ------------------------------------- | -------- | ----------- | ---- | ---------------------------------- | --------------------- |
| `$.metadata.name`                     | 资源 ID  | text        | 是   | 前缀 `vip-`，10-20 字符，字母数字- | 自动生成，用户可修改  |
| `$.metadata.annotations.cloudResName` | 资源名称 | text        | 是   | 3-20 字符                          | 用户定义的显示名称    |
| `$.metadata.annotations.cloudResDesc` | 资源描述 | textarea    | 否   | 最多 500 字符                      | 资源说明              |
| `$.spec.vpc`                          | 所属 VPC | selectFetch | 是   | -                                  | 从 VPC 列表选择       |
| `$.spec.subnet`                       | 所属子网 | selectFetch | 是   | -                                  | 从所选 VPC 的子网选择 |

###### 自动设置字段

| 字段路径                             | 设置值          | 说明                 |
| ------------------------------------ | --------------- | -------------------- |
| `$.apiVersion`                       | `kubeovn.io/v1` | API 版本             |
| `$.kind`                             | `Vip`           | 资源类型             |
| `$.metadata.labels.[cloud.res.type]` | `vip`           | 资源类型标识         |
| `$.metadata.labels.[vpc-res]`        | `{vpcName}`     | 关联的 VPC 名称      |
| `$.metadata.labels.[subnet-res]`     | `{subnetName}`  | 关联的子网名称       |
| `$.spec.v4ip`                        | 自动分配        | 从子网 CIDR 自动分配 |
| `$.spec.macAddress`                  | 自动分配        | 自动生成 MAC 地址    |

###### 数据获取逻辑

1. **VPC 列表**: 查询 `vpcs.kubeovn.io`，标签选择器 `cloud.res.type=vpc`
2. **子网列表**: 查询 `subnets.kubeovn.io`，标签选择器 `vpc-subnet={vpcName}`

---

##### 详情页展示

###### 1. 基础信息

| 字段路径                             | 显示名称 | 说明               |
| ------------------------------------ | -------- | ------------------ |
| `.metadata.name`                     | 资源 ID  | VIP 唯一标识       |
| `.metadata.annotations.cloudResName` | 资源名称 | 用户定义的显示名称 |
| `.metadata.annotations.cloudResDesc` | 资源描述 | 资源说明           |
| `.metadata.creationTimestamp`        | 创建时间 | 资源创建时间       |
| `.spec.vpc`                          | 所属 VPC | VPC 名称           |
| `.spec.subnet`                       | 所属子网 | 子网名称           |
| `.spec.v4ip`                         | VIP 地址 | 虚拟 IP 地址       |
| `.spec.macAddress`                   | MAC 地址 | MAC 地址           |

###### 2. 使用情况

| 字段     | 说明                           |
| -------- | ------------------------------ |
| 使用状态 | 是否被负载均衡器或其他资源使用 |
| 关联资源 | 使用该 VIP 的资源名称和类型    |

---

##### 删除验证规则

- 检查 VIP 是否被负载均衡器使用
- 如正在使用，阻止删除并提示："VIP 正在使用中，请先解绑后再删除"

---

#### 2.2.8 Envoy 网关

##### 功能描述

管理 Envoy 网关配置及 HTTP 路由规则。Envoy 网关是一个复杂的模块，采用 Kubernetes Gateway API 标准，支持多层级资源管理。该模块实现了从 Gateway → Listener → HTTPRoute → Rule → MatchPath/BackendRef 的完整链路管理。

##### 架构概览

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        Envoy 网关架构                                    │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────────┐      ┌─────────────┐      ┌─────────────────────┐     │
│  │   Gateway   │ ───→ │  Listener   │ ───→ │     HTTPRoute       │     │
│  │  (网关实例)  │      │  (监听器)    │      │    (路由规则)        │     │
│  └─────────────┘      └─────────────┘      └──────────┬──────────┘     │
│                                                       │                 │
│                                                       ↓                 │
│                                              ┌─────────────────┐        │
│                                              │      Rule       │        │
│                                              │   (路由规则组)   │        │
│                                              └────────┬────────┘        │
│                                                       │                 │
│                                    ┌──────────────────┼─────────────────┐│
│                                    ↓                  ↓                 ││
│                           ┌─────────────┐    ┌─────────────┐           ││
│                           │  MatchPath  │    │ BackendRef  │           ││
│                           │ (路径匹配)   │    │ (后端引用)   │           ││
│                           └─────────────┘    └─────────────┘           ││
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

##### CRD 资源清单

| 资源类型     | API 组                    | 版本 | 说明           |
| ------------ | ------------------------- | ---- | -------------- |
| Gateway      | gateway.networking.k8s.io | v1   | 网关实例       |
| GatewayClass | gateway.networking.k8s.io | v1   | 网关类         |
| HTTPRoute    | gateway.networking.k8s.io | v1   | HTTP 路由规则  |
| EnvoyProxy   | gateway.envoyproxy.io     | v1   | Envoy 代理配置 |

##### 资源关联关系

```
Gateway.spec.gatewayClassName ──→ GatewayClass (格式: {vpc}-{subnet})
         │
         ├── spec.listeners[] ──→ Listener (监听器列表)
         │         │
         │         ├── name: 监听器名称
         │         ├── protocol: HTTP/HTTPS/TCP
         │         ├── port: 监听端口
         │         └── hostname: 域名 (可选)
         │
         └── 关联 HTTPRoute (通过 parentRefs)
                   │
                   ├── spec.rules[].matches[] ──→ MatchPath (路径匹配)
                   │         │
                   │         ├── path.type: PathPrefix/Exact/RegularExpression
                   │         └── path.value: 路径值
                   │
                   └── spec.rules[].backendRefs[] ──→ BackendRef (后端引用)
                             │
                             ├── name: 后端服务名称 (Backend Group)
                             ├── port: 服务端口
                             └── weight: 权重 (0-100)
```

##### 功能清单

| 功能            | 操作   | 说明                       |
| --------------- | ------ | -------------------------- |
| Gateway 列表    | READ   | 展示所有 Envoy 网关实例    |
| 创建 Gateway    | CREATE | 创建新的网关实例           |
| 删除 Gateway    | DELETE | 删除网关及其关联资源       |
| Listener 管理   | CRUD   | 管理网关监听器             |
| HTTPRoute 创建  | CREATE | 为 Listener 创建 HTTP 路由 |
| MatchPath 管理  | CRUD   | 管理路径匹配规则           |
| BackendRef 管理 | CRUD   | 管理后端服务引用           |

---

##### 2.2.8.1 Gateway (网关实例)

###### 数据结构

```typescript
interface Gateway {
  apiVersion: 'gateway.networking.k8s.io/v1';
  kind: 'Gateway';
  metadata: {
    name: string; // 格式: egw-{uuid}
    namespace: 'default';
    labels: {
      'cloud.res.type': 'envoy-gateway'; // 资源类型标识
    };
    annotations: {
      cloudResName: string; // 资源名称
      cloudResDesc?: string; // 资源描述
    };
  };
  spec: {
    gatewayClassName: string; // 格式: {vpcName}-{subnetName}
    listeners: Listener[]; // 监听器列表
  };
}
```

###### 表单字段定义

```json
{
  "fields": [
    {
      "id": "$.metadata.name",
      "label": "资源 ID",
      "type": "text",
      "required": true,
      "defaultValue": {
        "prefix": "egw-",
        "autoGenerate": true
      }
    },
    {
      "id": "$.metadata.annotations.cloudResName",
      "label": "资源名称",
      "type": "text",
      "required": true,
      "validation": {
        "minLength": 3,
        "maxLength": 20
      }
    },
    {
      "id": "$.metadata.annotations.cloudResDesc",
      "label": "资源描述",
      "type": "textarea",
      "required": false,
      "validation": {
        "maxLength": 500
      }
    },
    {
      "id": "$.tmp.vpc",
      "label": "VPC 网络",
      "type": "selectFetch",
      "required": true,
      "dataSource": {
        "type": "vpcs"
      },
      "description": "级联选择"
    },
    {
      "id": "$.tmp.subnet",
      "label": "子网",
      "type": "selectFetch",
      "required": true,
      "dependsOn": "$.tmp.vpc",
      "dataSource": {
        "type": "subnets"
      },
      "description": "依赖 VPC，生成 gatewayClassName"
    },
    {
      "id": "$.spec.listeners[0].name",
      "label": "监听器 ID",
      "type": "text",
      "required": true,
      "defaultValue": {
        "prefix": "egwl-",
        "autoGenerate": true
      }
    },
    {
      "id": "$.spec.listeners[0].protocol",
      "label": "监听协议",
      "type": "select",
      "required": true,
      "options": ["HTTP", "HTTPS", "TCP"]
    },
    {
      "id": "$.spec.listeners[0].port",
      "label": "监听端口",
      "type": "number",
      "required": true,
      "validation": {
        "min": 1,
        "max": 65535
      }
    },
    {
      "id": "$.spec.listeners[0].hostname",
      "label": "域名",
      "type": "text",
      "required": false,
      "validation": {
        "pattern": "^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\\.[a-zA-Z]{2,})+$"
      }
    }
  ]
}
```

###### 列表展示列定义

````json
{
  "columns": [
    {
      "name": "资源 ID",
      "dataPath": ".metadata.name",
      "link": true,
      "linkTarget": "gatewayDetails"
    },
    {
      "name": "资源名称",
      "dataPath": ".metadata.annotations.cloudResName"
    },
    {
      "name": "资源描述",
      "dataPath": ".metadata.annotations.cloudResDesc"
    },
    {
      "name": "监听器",
      "dataPath": ".spec.listeners",
      "link": true,
      "linkTarget": "listenerDetails"
    },
    {
      "name": "创建时间",
      "dataPath": ".metadata.creationTimestamp",
      "format": "relativeTime"
    }
  ]
}

---

##### 2.2.8.2 Listener (监听器)

###### 数据结构

```typescript
interface Listener {
  apiVersion: 'gateway.networking.k8s.io/v1';
  kind: 'Listener';
  metadata: {
    name: string; // 格式: {gatewayName}-listener-{index}
  };
  spec: {
    name: string; // 监听器名称
    protocol: 'HTTP' | 'HTTPS' | 'TCP';
    port: number; // 监听端口
    hostname?: string; // 域名
    routename?: string; // 关联的 HTTPRoute 名称
    status: ListenerStatus; // 状态
  };
}
````

###### Listener 状态

| 状态值      | 说明       |
| ----------- | ---------- |
| `available` | 已生效     |
| `new`       | 新增待保存 |
| `deleted`   | 待删除     |

###### 功能说明

- Listener 是 Gateway 的子资源，存储在 `Gateway.spec.listeners` 数组中
- 每个 Listener 可以关联一个 HTTPRoute
- 支持添加、删除、修改 Listener
- 修改后通过 `gateway.patch({ spec: { listeners: [...] } })` 生效

---

##### 2.2.8.3 HTTPRoute (HTTP 路由)

###### 数据结构

```typescript
interface HTTPRoute {
  apiVersion: 'gateway.networking.k8s.io/v1';
  kind: 'HTTPRoute';
  metadata: {
    name: string; // 格式: httpr-{uuid}
    namespace: 'default';
    labels: {
      'cloud.res.route.gw.{gatewayName}': ''; // 关联的 Gateway
      'cloud.res.route.gc': '{gatewayClassName}';
    };
  };
  spec: {
    parentRefs: [
      {
        name: string; // Gateway 名称
        sectionName: string; // Listener 名称
      }
    ];
    hostnames?: string[]; // 匹配域名
    rules: HTTPRouteRule[]; // 路由规则
  };
}

interface HTTPRouteRule {
  matches: PathMatch[]; // 路径匹配规则
  backendRefs: BackendRef[]; // 后端引用
}

interface PathMatch {
  path: {
    type: 'PathPrefix' | 'Exact' | 'RegularExpression';
    value: string;
  };
}

interface BackendRef {
  name: string; // 后端服务名称
  port: number; // 服务端口
  weight?: number; // 权重 (0-100)
}
```

###### 创建 HTTPRoute 表单字段定义

```json
{
  "fields": [
    {
      "id": "$.metadata.name",
      "label": "路由 ID",
      "type": "text",
      "required": true,
      "defaultValue": {
        "prefix": "httpr-",
        "autoGenerate": true
      }
    },
    {
      "id": "$.spec.parentRefs[0].name",
      "label": "Gateway",
      "type": "hidden",
      "required": true,
      "autoFill": true
    },
    {
      "id": "$.spec.parentRefs[0].sectionName",
      "label": "Listener",
      "type": "hidden",
      "required": true,
      "autoFill": true
    },
    {
      "id": "$.spec.rules[0].matches[0].path.type",
      "label": "路径匹配类型",
      "type": "select",
      "required": true,
      "options": ["PathPrefix", "Exact", "RegularExpression"]
    },
    {
      "id": "$.spec.rules[0].matches[0].path.value",
      "label": "路径值",
      "type": "text",
      "required": true,
      "validation": {
        "pattern": "^/"
      },
      "description": "以 / 开头"
    },
    {
      "id": "$.spec.rules[0].backendRefs[0].name",
      "label": "后端服务",
      "type": "selectFetch",
      "required": true,
      "dataSource": {
        "type": "backendGroups"
      },
      "description": "从 Backend Group 选择"
    },
    {
      "id": "$.spec.rules[0].backendRefs[0].port",
      "label": "后端端口",
      "type": "number",
      "required": true,
      "validation": {
        "min": 1,
        "max": 65535
      }
    },
    {
      "id": "$.spec.rules[0].backendRefs[0].weight",
      "label": "权重",
      "type": "number",
      "required": true,
      "validation": {
        "min": 0,
        "max": 100
      },
      "defaultValue": 100
    }
  ]
}

---

##### 2.2.8.4 Rule/MatchPath/BackendRef (虚拟子对象)

###### 架构说明

HTTPRoute 的 `spec.rules` 是一个复杂的多层嵌套结构，为便于管理，系统将其虚拟化为多个独立对象：

```

HTTPRoute
│
└── Rule (虚拟对象)
│
├── MatchPath (虚拟对象) - 路径匹配规则
│
└── BackendRef (虚拟对象) - 后端服务引用

````

###### MatchPath 虚拟对象

```typescript
interface MatchPath {
  apiVersion: 'gateway.networking.k8s.io/v1';
  kind: 'MatchPath';
  metadata: { name: string }; // 格式: {ruleName}-path-{index}
  spec: {
    type: 'PathPrefix' | 'Exact' | 'RegularExpression';
    value: string; // 路径值
    status: 'available' | 'new' | 'deleted';
  };
}
````

###### BackendRef 虚拟对象

```typescript
interface BackendRef {
  apiVersion: 'gateway.networking.k8s.io/v1';
  kind: 'BackendRef';
  metadata: { name: string }; // 格式: {ruleName}-backend-{index}
  spec: {
    group?: string; // API Group (可选)
    kind?: string; // 资源类型，默认 Service
    name: string; // 后端服务名称
    port: number; // 服务端口
    weight: number; // 权重
    status: 'available' | 'new' | 'deleted';
  };
}
```

###### 操作流程

```
┌─────────────────────────────────────────────────────────────────┐
│                  HTTPRoute 规则管理流程                          │
├─────────────────────────────────────────────────────────────────┤
│  1. 用户从 Gateway 列表进入 Listener 详情页                     │
│     ↓                                                           │
│  2. 点击"创建 HTTPRoute"按钮                                    │
│     ↓                                                           │
│  3. 填写路径匹配规则和后端引用                                   │
│     ↓                                                           │
│  4. 创建 HTTPRoute 资源                                         │
│     ↓                                                           │
│  5. 进入 HTTPRoute 详情页，管理 MatchPath 和 BackendRef         │
│     ↓                                                           │
│  6. 添加/删除 MatchPath 或 BackendRef                           │
│     ↓                                                           │
│  7. 点击"应用"保存变更                                          │
│     ↓                                                           │
│  8. 调用 httpRoute.patch 更新 spec.rules                        │
└─────────────────────────────────────────────────────────────────┘
```

###### 关键代码逻辑

```typescript
// 从 HTTPRoute 提取 Rule 列表
function getRule(routeItem, changeDataFn) {
  const ruleData = routeItem.spec?.rules?.[0];
  const ruleObj = new Rule({
    metadata: { name: `${routeName}-rule-0` },
    spec: { status: 'available' },
  });
  ruleObj.matcheItems = getMatchList(ruleObj, ruleData?.matches, changeDataFn);
  ruleObj.backendRefItems = getBackendRefList(ruleObj, ruleData?.backendRefs, changeDataFn);
  return ruleObj;
}

// 保存 HTTPRoute 变更
function httpRouteRulesPatch(routeItem, ruleItems) {
  const rules = ruleItems
    .filter(r => r.spec.status !== 'deleted')
    .map(rule => ({
      matches: rule.matcheItems
        .filter(m => m.spec.status !== 'deleted')
        .map(m => ({ path: { type: m.spec.type, value: m.spec.value } })),
      backendRefs: rule.backendRefItems
        .filter(b => b.spec.status !== 'deleted')
        .map(b => ({ name: b.spec.name, port: b.spec.port, weight: b.spec.weight })),
    }));
  return routeItem.patch({ spec: { rules } });
}
```

---

##### 用户场景

| 场景           | 操作步骤                                                    |
| -------------- | ----------------------------------------------------------- |
| 创建网关       | 点击"创建 Gateway" → 选择 VPC/子网 → 配置监听器 → 确认      |
| 添加监听器     | 进入 Gateway 详情 → 添加监听器 → 填写协议/端口 → 应用       |
| 创建 HTTP 路由 | 进入 Listener 详情 → 创建 HTTPRoute → 配置路径和后端 → 确认 |
| 管理路径匹配   | 进入 HTTPRoute 详情 → 添加/删除 MatchPath → 应用            |
| 管理后端引用   | 进入 HTTPRoute 详情 → 添加/删除 BackendRef → 应用           |
| 流量灰度发布   | 配置多个 BackendRef，设置不同 weight 实现流量分配           |

---

#### 2.2.10 边界路由器

##### 功能描述

⚠️ **当前状态**: 占位实现，功能待开发

管理 VPC 边界路由器，实现 VPC 与外部网络（如其他 VPC、本地数据中心、公网）的连接。边界路由器作为 VPC 的出入口网关，提供路由转发和网络地址转换功能。

**核心功能**:

- 创建和管理边界路由器
- 配置路由表，定义流量转发规则
- 设置网络地址转换（NAT）规则
- 连接多个 VPC 实现对等连接
- 配置 VPN 连接本地数据中心

##### 功能清单

| 功能          | 操作   | 状态      | 说明                 |
| ------------- | ------ | --------- | -------------------- |
| 列表展示      | READ   | ⏳ 待实现 | 展示所有边界路由器   |
| 创建路由器    | CREATE | ⏳ 待实现 | 创建新的边界路由器   |
| 删除路由器    | DELETE | ⏳ 待实现 | 删除边界路由器       |
| 配置路由表    | UPDATE | ⏳ 待实现 | 添加/删除路由规则    |
| 配置 NAT 规则 | UPDATE | ⏳ 待实现 | 设置 SNAT/DNAT 规则  |
| VPC 对等连接  | CREATE | ⏳ 待实现 | 连接两个 VPC         |
| VPN 配置      | UPDATE | ⏳ 待实现 | 配置 IPSec VPN 连接  |
| 查看详情      | READ   | ⏳ 待实现 | 查看路由器配置和状态 |

##### CRD 资源

- **资源类型**: `Vpc` (通过扩展字段) 或自定义 CRD
- **标签选择器**: `cloud.res.type=border-router`

##### 用户场景

| 场景       | 描述                                |
| ---------- | ----------------------------------- |
| VPC 互联   | 连接多个 VPC，实现跨 VPC 通信       |
| 混合云连接 | 通过 VPN 连接本地数据中心和云上 VPC |
| 公网访问   | 配置 NAT 网关，实现私网资源访问公网 |
| 网络隔离   | 通过路由策略控制不同网络之间的访问  |

---

#### 2.2.11 网络流量镜像

##### 功能描述

⚠️ **当前状态**: 占位实现，功能待开发

管理网络流量镜像功能，将指定网络接口的流量复制到另一个接口用于分析、监控或安全审计。流量镜像支持全量镜像和采样镜像，不影响原流量的正常转发。

**核心功能**:

- 创建和管理流量镜像会话
- 选择源网络接口（被镜像端）
- 配置目标分析接口（镜像接收端）
- 支持全量镜像和采样镜像
- 配置镜像过滤规则（按协议、端口等）

##### 功能清单

| 功能          | 操作   | 状态      | 说明                       |
| ------------- | ------ | --------- | -------------------------- |
| 列表展示      | READ   | ⏳ 待实现 | 展示所有流量镜像会话       |
| 创建镜像会话  | CREATE | ⏳ 待实现 | 创建新的流量镜像配置       |
| 删除镜像会话  | DELETE | ⏳ 待实现 | 删除流量镜像配置           |
| 修改镜像配置  | UPDATE | ⏳ 待实现 | 调整镜像源、目标或过滤规则 |
| 启用/禁用镜像 | UPDATE | ⏳ 待实现 | 控制镜像会话的启停         |
| 查看镜像详情  | READ   | ⏳ 待实现 | 查看镜像配置和统计信息     |

##### CRD 资源

- **资源类型**: 自定义 CRD（如 `MirrorSession`）
- **标签选择器**: `cloud.res.type=traffic-mirror`

##### 用户场景

| 场景     | 描述                                         |
| -------- | -------------------------------------------- |
| 安全审计 | 镜像流量到安全设备进行分析，检测攻击行为     |
| 网络监控 | 将流量镜像到监控平台，进行性能分析和故障排查 |
| 合规要求 | 满足行业合规要求，留存网络流量日志           |
| 应用调试 | 镜像特定应用流量，进行协议分析和问题定位     |

---

### 2.3 计算模块 (Compute)

#### 2.3.1 云服务器

##### 功能描述

管理云服务器实例（基于 Kubernetes Pod 实现）。云服务器是运行用户工作负载的核心计算资源，通过 Pod 封装实现，支持自定义镜像、网络配置、SSH 密钥挂载和业务标签管理。

**核心功能**:

- 基于表单创建云服务器实例，无需编写 YAML
- 级联选择 VPC 和子网，自动配置网络
- 支持镜像和 SSH 密钥的动态选择
- 业务标签管理，支持添加/移除标签
- 实例详情展示，包括网络信息和资源配置

##### CRD 资源

- **资源类型**: `Pod` (Kubernetes 原生资源)
- **命名空间**: `default`
- **标签选择器**: `cloud.res.type=cloud-instance`

##### 数据结构

```typescript
interface CloudInstance {
  apiVersion: 'v1';
  kind: 'Pod';
  metadata: {
    name: string; // 格式: i-{uuid}
    namespace: 'default';
    labels: {
      'cloud.res.type': 'cloud-instance';
      [key: string]: string; // 业务标签，格式: cloud.label.{vpcName}.{key}=value
    };
    annotations: {
      cloudResName: string; // 资源名称
      cloudResDesc?: string; // 资源描述
      'ovn.kubernetes.io/logical_switch': string; // 所属子网
      'ovn.kubernetes.io/ip_address': string; // 分配的 IP
      'ovn.kubernetes.io/mac_address': string; // 分配的 MAC
      'ovn.kubernetes.io/logical_router': string; // 所属 VPC
      podType: 'cloudInstance';
    };
  };
  spec: {
    containers: [
      {
        name: 'cloud-instance-container';
        image: string; // 镜像地址
        securityContext: {
          privileged: true;
        };
        volumeMounts?: [
          {
            name: 'authorized-keys-conf';
            mountPath: '/root/.ssh/authorized_keys';
            subPath: 'ssh-pub';
          }
        ];
      }
    ];
    volumes?: [
      {
        name: 'authorized-keys-conf';
        configMap: {
          name: string; // SSH 密钥 ConfigMap 名称
          namespace: 'cloud-ssh-keys';
          defaultMode: 420;
        };
      }
    ];
  };
  status: {
    phase: 'Pending' | 'Running' | 'Succeeded' | 'Failed' | 'Unknown';
  };
}
```

##### 表单字段定义

```json
{
  "fields": [
    {
      "id": "$.metadata.name",
      "label": "资源 ID",
      "type": "text",
      "required": true,
      "defaultValue": {
        "prefix": "i-",
        "autoGenerate": true
      }
    },
    {
      "id": "$.metadata.annotations.cloudResName",
      "label": "资源名称",
      "type": "text",
      "required": true
    },
    {
      "id": "$.metadata.annotations.cloudResDesc",
      "label": "资源描述",
      "type": "textarea",
      "required": false
    },
    {
      "id": "$.spec.vpc.ignoredValue",
      "label": "VPC 网络",
      "type": "selectFetch",
      "required": true,
      "dataSource": {
        "type": "vpcs"
      }
    },
    {
      "id": "$.metadata.annotations.[ovn.kubernetes.io/logical_switch]",
      "label": "私有网络",
      "type": "selectFetch",
      "required": true,
      "dependsOn": "$.spec.vpc.ignoredValue"
    },
    {
      "id": "$.spec.containers[0].image",
      "label": "镜像",
      "type": "select",
      "required": true,
      "dataSource": {
        "type": "images"
      }
    },
    {
      "id": "$.spec.volumes[0].configMap.name",
      "label": "SSH 密钥",
      "type": "select",
      "required": false,
      "dataSource": {
        "type": "sshKeys"
      }
    }
  ]
}
```

##### 功能清单

| 功能     | 操作   | 状态      | 说明                 |
| -------- | ------ | --------- | -------------------- |
| 列表展示 | READ   | ✅ 已实现 | 展示所有云服务器实例 |
| 创建实例 | CREATE | ✅ 已实现 | 通过表单创建云服务器 |
| 删除实例 | DELETE | ✅ 已实现 | 删除云服务器实例     |
| 编辑实例 | UPDATE | ✅ 已实现 | 修改实例名称、描述   |
| 添加标签 | UPDATE | ✅ 已实现 | 为实例添加业务标签   |
| 移除标签 | UPDATE | ✅ 已实现 | 移除实例的业务标签   |
| 查看详情 | READ   | ✅ 已实现 | 查看实例详细信息     |

##### 列表展示列定义

| 列名     | 数据路径                                                   | 说明                  |
| -------- | ---------------------------------------------------------- | --------------------- |
| 资源 ID  | `.metadata.name`                                           | 链接到详情页          |
| 资源名称 | `.metadata.annotations.cloudResName`                       | 显示名称              |
| 状态     | `.status.phase`                                            | Pod 运行状态          |
| 镜像     | `.spec.containers[0].image`                                | 容器镜像地址          |
| 子网     | `.metadata.annotations.[ovn.kubernetes.io/logical_switch]` | 所属子网              |
| IP 地址  | `.metadata.annotations.[ovn.kubernetes.io/ip_address]`     | 分配的 IP 地址        |
| 业务标签 | `.metadata.labels`                                         | 动态渲染 VPC 相关标签 |
| 创建时间 | `.metadata.creationTimestamp`                              | 相对时间格式          |

##### 标签管理

云服务器支持业务标签管理，标签用于后端服务器组的选择器匹配。

**标签存储格式**:

- 标签存储在 ConfigMap 中，命名空间: `cloud-instance-labels`
- ConfigMap 名称格式: `cloud.label.{vpcName}.{labelKey}`
- 标签在 Pod 上的格式: `cloud.label.{vpcName}.{labelKey}={labelValue}`

**标签管理功能**:

| 功能     | 操作   | 说明                            |
| -------- | ------ | ------------------------------- |
| 添加标签 | CREATE | 从 VPC 标签列表选择并添加到实例 |
| 移除标签 | DELETE | 从实例移除指定标签              |
| 查看标签 | READ   | 在列表和详情页展示实例的标签    |

**标签操作流程**:

```
用户进入云服务器列表 → 点击实例操作菜单 → 选择"添加标签"
→ 系统加载该 VPC 下的可用标签列表 → 用户选择标签 → 确认
→ 系统调用 patch 更新 Pod labels
```

**关键代码逻辑**:

```typescript
// 获取 VPC 下的标签列表
function getLabelsFromConfigMap(vpcName: string) {
  const labelSelector = `cloud.label.${vpcName}`;
  return configMaps
    .filter(cm => cm.metadata.name.startsWith(labelSelector))
    .map(cm => {
      const key = cm.metadata.name.replace(`${labelSelector}.`, '');
      return `${key}=${cm.data.value}`;
    });
}

// 添加标签到 Pod
async function addLabelToPod(pod, vpcName, labelKey, labelValue) {
  const fullLabelKey = `cloud.label.${vpcName}.${labelKey}`;
  const patchData = {
    metadata: {
      labels: {
        [fullLabelKey]: labelValue,
      },
    },
  };
  return pod.patch(patchData);
}
```

---

#### 2.3.2 镜像管理

##### 功能描述

管理云服务器镜像配置。镜像信息存储在 Kubernetes ConfigMap 资源中，用于云服务器创建时选择操作系统镜像。

##### CRD 资源

- **资源类型**: `ConfigMap` (Kubernetes 原生资源)
- **命名空间**: `cloud-instance-images`
- **标签选择器**: 无（通过命名空间隔离）

##### 数据结构

```typescript
interface InstanceImage {
  apiVersion: 'v1';
  kind: 'ConfigMap';
  metadata: {
    name: string; // 格式: img-{uuid}
    namespace: 'cloud-instance-images';
  };
  data: {
    resName: string; // 资源名称（显示名称）
    resDesc?: string; // 资源描述
    image: string; // 镜像地址（如 nginx:latest）
  };
}
```

##### 功能清单

| 功能     | 操作   | 说明                     |
| -------- | ------ | ------------------------ |
| 列表展示 | READ   | 展示所有可用镜像         |
| 创建镜像 | CREATE | 添加新的镜像配置         |
| 删除镜像 | DELETE | 删除镜像配置             |
| 编辑镜像 | UPDATE | 修改镜像名称、描述或地址 |

##### 表单字段定义

```json
{
  "fields": [
    {
      "id": "$.metadata.name",
      "label": "资源 ID",
      "type": "text",
      "required": true,
      "defaultValue": {
        "prefix": "img-",
        "autoGenerate": true
      },
      "validation": {
        "minLength": 10,
        "maxLength": 20
      }
    },
    {
      "id": "$.data.resName",
      "label": "资源名称",
      "type": "text",
      "required": true,
      "validation": {
        "minLength": 3,
        "maxLength": 20
      }
    },
    {
      "id": "$.data.resDesc",
      "label": "资源描述",
      "type": "textarea",
      "required": false,
      "validation": {
        "maxLength": 500
      }
    },
    {
      "id": "$.data.image",
      "label": "镜像地址",
      "type": "text",
      "required": true,
      "validation": {
        "minLength": 1,
        "maxLength": 500
      },
      "description": "Docker 镜像地址"
    }
  ]
}
```

##### 列表展示列定义

````json
{
  "columns": [
    {
      "name": "资源 ID",
      "dataPath": ".metadata.name"
    },
    {
      "name": "资源名称",
      "dataPath": ".data.resName"
    },
    {
      "name": "资源描述",
      "dataPath": ".data.resDesc"
    },
    {
      "name": "镜像地址",
      "dataPath": ".data.image"
    },
    {
      "name": "创建时间",
      "dataPath": ".metadata.creationTimestamp",
      "format": "relativeTime"
    }
  ]
}

##### 用户场景

| 场景     | 操作步骤                                   |
| -------- | ------------------------------------------ |
| 添加镜像 | 点击"创建镜像" → 填写名称和镜像地址 → 确认 |
| 选择镜像 | 创建云服务器时从镜像列表选择               |
| 修改镜像 | 点击镜像 → 编辑 → 修改镜像地址 → 保存      |

##### 与其他模块的关联

- **云服务器创建**: 创建云服务器时，从镜像列表选择 `$.data.image` 作为 Pod 的容器镜像
- **命名空间**: 所有镜像 ConfigMap 存储在 `cloud-instance-images` 命名空间

---

#### 2.3.3 SSH 密钥

##### 功能描述

管理 SSH 公钥，用于云服务器登录认证。SSH 公钥存储在 ConfigMap 中，创建云服务器时可选择挂载到实例中。

##### CRD 资源

- **资源类型**: `ConfigMap` (Kubernetes 原生资源)
- **命名空间**: `default`
- **标签选择器**: `cloud.res.type=ssh-key`

##### 数据结构

```typescript
interface SSHKey {
  apiVersion: 'v1';
  kind: 'ConfigMap';
  metadata: {
    name: string; // 格式: kp-{uuid}
    namespace: 'default';
    labels: {
      'cloud.res.type': 'ssh-key'; // 资源类型标识
    };
  };
  data: {
    resName: string; // 资源名称（显示名称）
    resDesc?: string; // 资源描述
    'ssh-pub': string; // SSH 公钥内容
  };
}
````

##### 功能清单

| 功能     | 操作   | 说明                   |
| -------- | ------ | ---------------------- |
| 列表展示 | READ   | 展示所有 SSH 密钥      |
| 创建密钥 | CREATE | 添加新的 SSH 公钥      |
| 删除密钥 | DELETE | 删除 SSH 密钥配置      |
| 编辑密钥 | UPDATE | 修改密钥名称或公钥内容 |

##### 表单字段定义

```json
{
  "fields": [
    {
      "id": "$.metadata.name",
      "label": "资源 ID",
      "type": "text",
      "required": true,
      "defaultValue": {
        "prefix": "kp-",
        "autoGenerate": true
      },
      "validation": {
        "minLength": 10,
        "maxLength": 20
      }
    },
    {
      "id": "$.data.resName",
      "label": "资源名称",
      "type": "text",
      "required": true,
      "validation": {
        "minLength": 3,
        "maxLength": 20
      }
    },
    {
      "id": "$.data.resDesc",
      "label": "资源描述",
      "type": "textarea",
      "required": false,
      "validation": {
        "maxLength": 500
      }
    },
    {
      "id": "$.data.ssh-pub",
      "label": "SSH 公钥",
      "type": "textarea",
      "required": false,
      "validation": {
        "maxLength": 8000
      },
      "description": "SSH 公钥内容"
    }
  ]
}
```

##### 列表展示列定义

````json
{
  "columns": [
    {
      "name": "资源 ID",
      "dataPath": ".metadata.name"
    },
    {
      "name": "资源名称",
      "dataPath": ".data.resName"
    },
    {
      "name": "资源描述",
      "dataPath": ".data.resDesc"
    },
    {
      "name": "创建时间",
      "dataPath": ".metadata.creationTimestamp",
      "format": "relativeTime"
    }
  ]
}

##### 用户场景

| 场景          | 操作步骤                                    |
| ------------- | ------------------------------------------- |
| 添加 SSH 密钥 | 点击"创建密钥" → 填写名称 → 粘贴公钥 → 确认 |
| 选择密钥      | 创建云服务器时从密钥列表选择                |
| 更换密钥      | 删除旧密钥 → 创建新密钥 → 重新部署实例      |

##### 与其他模块的关联

- **云服务器创建**: 创建云服务器时，选择 SSH 密钥会将其挂载为 Volume，公钥写入 `~/.ssh/authorized_keys`
- **挂载方式**: 通过 `spec.volumes[].configMap.name` 引用 SSH 密钥 ConfigMap

---

#### 2.3.4 网卡

##### 功能描述

管理云服务器网卡（IP 地址分配）。网卡功能基于 Kube-OVN 的 IP 资源实现，展示每个云服务器实例分配到的网络接口信息，包括 IP 地址、MAC 地址、所属子网等。

**核心功能**:
- 展示所有已分配的 IP 地址（网卡）列表
- 查看网卡与云服务器实例的关联关系
- 展示网卡的子网归属和地址信息

**重要说明**: 网卡资源为只读展示，创建和删除操作由 Kube-OVN 自动管理（随云服务器创建/删除自动分配/释放）。

##### CRD 资源

- **资源类型**: `IP` (Kube-OVN CRD)
- **资源名称**: `ips.kubeovn.io`
- **标签选择器**: 无（展示所有 IP）

##### 数据结构

```yaml
apiVersion: kubeovn.io/v1
kind: IP
metadata:
  labels:
    ovn.kubernetes.io/ip_reserved: "false"
    ovn.kubernetes.io/node-name: k8s-node
    ovn.kubernetes.io/subnet: subnet-xxx
    subnet-xxx: ""
  name: i-xxxx.default  # 格式: {podName}.{namespace}
spec:
  ipAddress: 192.168.0.2
  macAddress: ae:14:5e:cb:86:94
  namespace: default
  podName: i-xxxx       # 关联的云服务器名称
  subnet: subnet-xxx    # 所属子网
  v4IpAddress: 192.168.0.2
```

##### 功能清单

| 功能           | 操作   | 状态     | 说明                                      |
| -------------- | ------ | -------- | ----------------------------------------- |
| 列表展示       | READ   | ✅ 已实现 | 展示所有网卡（IP）信息                    |
| 查看详情       | READ   | ✅ 已实现 | 查看网卡详细信息                          |
| 创建网卡       | CREATE | ⛔ 不支持 | 由 Kube-OVN 自动分配                      |
| 删除网卡       | DELETE | ⛔ 不支持 | 随云服务器删除自动释放                    |

##### 列表展示列定义

| 列名           | 数据路径                     | 说明                      |
| -------------- | ---------------------------- | ------------------------- |
| 资源 ID        | `.metadata.name`             | IP 资源名称               |
| 所属子网       | `.spec.subnet`               | 链接到子网详情            |
| IP 地址        | `.spec.ipAddress`            | 分配的 IPv4 地址          |
| MAC 地址       | `.spec.macAddress`           | 分配的 MAC 地址           |
| 关联实例       | `.spec.podName`              | 链接到云服务器详情        |
| 命名空间       | `.spec.namespace`            | 所属命名空间              |
| 创建时间       | `.metadata.creationTimestamp`| 相对时间格式              |

##### 与其他模块的关联

| 关联模块   | 关联方式                                          |
| ---------- | ------------------------------------------------- |
| 云服务器   | 通过 `spec.podName` 关联到云服务器实例            |
| 子网       | 通过 `spec.subnet` 关联到所属子网                 |
| VPC        | 通过子网间接关联到 VPC                            |

##### 用户场景

| 场景           | 描述                                                          |
| -------------- | ------------------------------------------------------------- |
| 查看网络配置   | 查看云服务器的 IP、MAC、子网等网络配置信息                    |
| 网络故障排查   | 通过网卡列表查看 IP 分配情况，排查网络问题                    |
| IP 地址管理    | 了解集群中 IP 地址的分配和使用情况                            |

---

#### 2.3.5 后端服务器组

##### 功能描述

管理负载均衡和 HTTP 路由的后端服务器组。**重要说明**：后端服务器组对应 Kubernetes 原生的 `Service` 资源（Headless Service），通过 `spec.selector` 选择匹配标签的云服务器实例，实现后端服务发现。

##### CRD 资源

- **资源类型**: `Service` (Kubernetes 原生资源)
- **命名空间**: `default`
- **标签选择器**: `cloud.res.type=backend-group`
- **Service 类型**: Headless Service (`spec.clusterIP: None`)

##### 数据结构

```typescript
interface BackendGroup {
  apiVersion: 'v1';
  kind: 'Service';
  metadata: {
    name: string; // 格式: bendg-{uuid}
    namespace: 'default';
    labels: {
      'cloud.res.type': 'backend-group'; // 资源类型标识
      'cloud.res.vpc': string; // 所属 VPC
    };
    annotations: {
      cloudResName: string; // 资源名称
      cloudResDesc?: string; // 资源描述
    };
  };
  spec: {
    clusterIP: 'None'; // Headless Service
    selector: { [key: string]: string }; // Pod 选择器标签
    ports: ServicePort[]; // 服务端口列表
  };
}

interface ServicePort {
  name?: string;
  port: number; // 服务端口
  targetPort: number; // 目标端口
  protocol?: 'TCP' | 'UDP';
}
````

##### 功能清单

| 功能         | 操作   | 说明                             |
| ------------ | ------ | -------------------------------- |
| 列表展示     | READ   | 展示所有后端服务器组             |
| 创建服务器组 | CREATE | 创建新的后端服务器组             |
| 删除服务器组 | DELETE | 删除后端服务器组                 |
| 编辑选择器   | UPDATE | 修改 selector 标签，更新后端实例 |
| 管理端口     | CRUD   | 添加/删除/修改服务端口           |
| 查看详情     | READ   | 查看服务器组详情及端口列表       |

##### 表单字段定义

```json
{
  "fields": [
    {
      "id": "$.metadata.name",
      "label": "资源 ID",
      "type": "text",
      "required": true,
      "defaultValue": {
        "prefix": "bendg-",
        "autoGenerate": true
      }
    },
    {
      "id": "$.metadata.annotations.cloudResName",
      "label": "资源名称",
      "type": "text",
      "required": true,
      "validation": {
        "minLength": 3,
        "maxLength": 20
      }
    },
    {
      "id": "$.metadata.annotations.cloudResDesc",
      "label": "资源描述",
      "type": "textarea",
      "required": false,
      "validation": {
        "maxLength": 500
      }
    },
    {
      "id": "$.spec.vpc.ignoredValue",
      "label": "VPC 网络",
      "type": "selectFetch",
      "required": true,
      "dataSource": {
        "type": "vpcs"
      },
      "description": "级联选择"
    },
    {
      "id": "$.metadata.labels.[cloud.res.vpc]",
      "label": "VPC 标签",
      "type": "hidden",
      "required": true,
      "autoFill": true
    },
    {
      "id": "$.spec.selector",
      "label": "选择器标签",
      "type": "multiSelect",
      "required": true,
      "dataSource": {
        "type": "instanceLabels"
      },
      "description": "从实例标签选择"
    },
    {
      "id": "$.spec.ports[0].port",
      "label": "服务端口",
      "type": "number",
      "required": true,
      "validation": {
        "min": 1,
        "max": 65535
      }
    },
    {
      "id": "$.spec.ports[0].targetPort",
      "label": "目标端口",
      "type": "hidden",
      "required": true,
      "autoFill": true,
      "description": "与服务端口相同"
    }
  ]
}

##### 与实例标签的联动机制

###### 标签来源

云服务器实例的标签存储在 ConfigMap 中，格式为：

```

命名空间: cloud-instance-labels
标签格式: cloud.label.{vpcName}.{labelKey}={labelValue}

```

###### 选择器配置流程

```

┌─────────────────────────────────────────────────────────────────┐
│ 后端服务器组与实例标签联动流程 │
├─────────────────────────────────────────────────────────────────┤
│ 1. 用户创建后端服务器组 │
│ ↓ │
│ 2. 选择 VPC 网络 │
│ ↓ │
│ 3. 系统从 ConfigMap 加载该 VPC 下的所有实例标签 │
│ (命名空间: cloud-instance-labels) │
│ ↓ │
│ 4. 用户从标签列表中选择一个或多个标签 │
│ (最多 5 个标签) │
│ ↓ │
│ 5. 选中的标签转换为 Service.spec.selector 格式 │
│ 例如: { app: web, version: v1 } │
│ ↓ │
│ 6. 创建 Headless Service │
│ ↓ │
│ 7. Kubernetes 自动发现匹配标签的 Pod (云服务器) │
│ ↓ │
│ 8. HTTPRoute/负载均衡器通过 Service 访问后端实例 │
└─────────────────────────────────────────────────────────────────┘

````

###### 标签选择示例

```typescript
// 从 ConfigMap 获取的标签列表
const availableLabels = [
  'cloud.label.vpc-xxx.app=web',
  'cloud.label.vpc-xxx.version=v1',
  'cloud.label.vpc-xxx.env=prod',
];

// 用户选择的标签（去除前缀后）
const selectedLabels = ['app=web', 'version=v1'];

// 转换为 Service.spec.selector
const selector = {
  app: 'web',
  version: 'v1',
};
````

##### 端口管理

端口作为虚拟子对象管理，存储在 `Service.spec.ports` 数组中：

| 字段     | 类型   | 说明                  |
| -------- | ------ | --------------------- |
| 端口名称 | text   | 自动生成              |
| 服务端口 | number | 对外暴露端口          |
| 目标端口 | number | 容器内部端口          |
| 状态     | select | new/available/deleted |

##### 列表展示列

| 列名     | 数据路径                             |
| -------- | ------------------------------------ |
| 资源 ID  | `.metadata.name`                     |
| 资源名称 | `.metadata.annotations.cloudResName` |
| 资源描述 | `.metadata.annotations.cloudResDesc` |
| VPC      | `.metadata.labels.cloud.res.vpc`     |
| 选择器   | `.spec.selector`                     |
| 端口     | `.spec.ports` (链接到端口详情)       |
| 创建时间 | `.metadata.creationTimestamp`        |

##### 与其他模块的关联

| 关联模块   | 关联方式                                          |
| ---------- | ------------------------------------------------- |
| 云服务器   | 通过 selector 标签匹配 Pod                        |
| Envoy 网关 | HTTPRoute 的 backendRefs 引用后端服务器组         |
| 负载均衡器 | switch-lb-rules 可引用后端服务器组                |
| 实例标签   | 从 ConfigMap (cloud-instance-labels) 获取标签列表 |

##### 用户场景

| 场景         | 操作步骤                                    |
| ------------ | ------------------------------------------- |
| 创建后端组   | 选择 VPC → 选择实例标签 → 配置端口 → 确认   |
| 更新后端实例 | 编辑选择器 → 添加/移除标签 → 应用           |
| 添加端口     | 进入端口详情 → 添加端口 → 填写端口号 → 应用 |
| 流量灰度发布 | 创建多个后端组，在 HTTPRoute 中配置不同权重 |

##### 关键代码逻辑

```typescript
// 标签数据提供者
function LabelDataProvider({ dependValue, setResRecord }) {
  return (
    <ConfigMapListProvider namespace="cloud-instance-labels">
      {configMaps => {
        const labels = configMaps
          .filter(cm => cm.metadata.name.startsWith(`cloud.label.${dependValue}`))
          .map(cm => {
            const key = cm.metadata.name.replace(`cloud.label.${dependValue}.`, '');
            const value = cm.data?.value || '';
            return `${key}=${value}`;
          });
        setResRecord({ [dependValue]: labels });
      }}
    </ConfigMapListProvider>
  );
}

// 选择器转换
function convertToSelector(selectedLabels: string[]): Record<string, string> {
  return selectedLabels.reduce((acc, label) => {
    const [key, value] = label.split('=');
    acc[key] = value;
    return acc;
  }, {});
}
```

---

#### 2.3.6 云标签

##### 功能描述

管理云服务器业务标签。云标签是用于标识和分类云服务器的键值对，主要用于后端服务器组的选择器匹配，实现基于标签的服务发现和流量路由。

**核心功能**:

- 创建和管理标签定义（每个 VPC 独立管理）
- 为云服务器实例添加/移除标签
- 标签与 VPC 关联，实现租户隔离
- 支持批量标签管理

**重要说明**: 云标签本身是一个独立的资源管理功能，与云服务器上的标签添加/移除操作配合使用。

##### CRD 资源

- **资源类型**: `ConfigMap` (Kubernetes 原生资源)
- **命名空间**: `cloud-instance-labels`
- **标签选择器**: `cloud.res.type=instance-label`

##### 数据结构

```typescript
interface CloudLabel {
  apiVersion: 'v1';
  kind: 'ConfigMap';
  metadata: {
    name: string; // 格式: label-{uuid}
    namespace: 'cloud-instance-labels';
    labels: {
      'cloud.res.type': 'instance-label';
      'cloud.label.vpc': string; // 所属 VPC
    };
    annotations: {
      cloudResName: string; // 资源名称
      cloudResDesc?: string; // 资源描述
    };
  };
  data: {
    labels: string; // JSON 数组格式: ["key1=value1", "key2=value2"]
  };
}

// 标签值对象（虚拟对象，用于前端展示）
interface LabelValue {
  spec: {
    key: string; // 标签键
    value: string; // 标签值
    status: 'new' | 'available' | 'deleted';
  };
}
```

##### 功能清单

| 功能         | 操作   | 状态      | 说明                       |
| ------------ | ------ | --------- | -------------------------- |
| 列表展示     | READ   | ✅ 已实现 | 展示所有标签组             |
| 创建标签组   | CREATE | ✅ 已实现 | 创建新的标签组（关联 VPC） |
| 删除标签组   | DELETE | ✅ 已实现 | 删除标签组                 |
| 添加标签值   | CREATE | ✅ 已实现 | 在标签组内添加键值对       |
| 删除标签值   | DELETE | ✅ 已实现 | 从标签组移除键值对         |
| 批量管理标签 | UPDATE | ✅ 已实现 | 批量添加/删除标签值        |
| 查看标签详情 | READ   | ✅ 已实现 | 查看标签组内的所有键值对   |

##### 表单字段定义

**标签组创建字段**:

| 字段     | 类型   | 必填 | 说明                  |
| -------- | ------ | ---- | --------------------- |
| 资源 ID  | text   | 是   | 格式: label-xxxxxxxxx |
| 资源名称 | text   | 是   | 显示名称              |
| 资源描述 | text   | 否   | 描述信息              |
| 所属 VPC | select | 是   | 选择标签所属的 VPC    |

**标签值字段（批量添加）**:

| 字段   | 类型   | 必填 | 说明                             |
| ------ | ------ | ---- | -------------------------------- |
| 标签键 | text   | 是   | 标签的键名，如 app、env、version |
| 标签值 | text   | 是   | 标签的值，如 web、prod、v1       |
| 状态   | select | 是   | new/available/deleted            |

##### 列表展示列定义

| 列名     | 数据路径                             | 说明            |
| -------- | ------------------------------------ | --------------- |
| 资源 ID  | `.metadata.name`                     | 链接到详情页    |
| 资源名称 | `.metadata.annotations.cloudResName` | 显示名称        |
| 资源描述 | `.metadata.annotations.cloudResDesc` | 描述信息        |
| 所属 VPC | `.metadata.labels.[cloud.label.vpc]` | 链接到 VPC 详情 |
| 标签数量 | `.data.labels` (解析后计数)          | 标签键值对数量  |
| 创建时间 | `.metadata.creationTimestamp`        | 相对时间格式    |

##### 标签详情页

标签详情页展示该标签组内的所有键值对，支持以下操作：

| 操作     | 说明                               |
| -------- | ---------------------------------- |
| 添加标签 | 添加新的键值对到标签组             |
| 删除标签 | 从标签组移除键值对                 |
| 批量删除 | 选择多个标签批量删除               |
| 应用变更 | 保存所有新增和删除操作到 ConfigMap |

**标签状态说明**:

| 状态      | 说明                             |
| --------- | -------------------------------- |
| new       | 新添加的标签，尚未保存           |
| available | 已存在的标签                     |
| deleted   | 标记为删除的标签，保存时会被移除 |

##### 与其他模块的关联

| 关联模块     | 关联方式                                       |
| ------------ | ---------------------------------------------- |
| VPC          | 每个标签组必须关联一个 VPC                     |
| 云服务器     | 云服务器可以添加该 VPC 下的标签                |
| 后端服务器组 | 后端组通过标签选择器匹配带有特定标签的云服务器 |

##### 用户场景

| 场景         | 描述                                                |
| ------------ | --------------------------------------------------- |
| 创建业务标签 | 为 VPC 创建标签组，定义业务标签如 app=web、env=prod |
| 标签管理     | 在标签组内添加、删除、修改标签键值对                |
| 实例打标签   | 为云服务器添加标签，用于服务发现和分组              |
| 服务发现配置 | 后端服务器组通过标签选择器匹配实例                  |

##### 关键代码逻辑

```typescript
// 从 ConfigMap 解析标签列表
function getLabels(configMapItem) {
  const labelsJson = JSON.parse(configMapItem.data.labels);
  return labelsJson.map(labelStr => {
    const separatorIndex = labelStr.indexOf('=');
    return {
      key: labelStr.substring(0, separatorIndex),
      value: labelStr.substring(separatorIndex + 1),
    };
  });
}

// 保存标签到 ConfigMap
function configMapLabelsPath(configMapItem, labelItems) {
  const labelsSet = new Set<string>();
  labelItems.forEach(item => {
    if (item.jsonData.spec.status !== 'deleted') {
      labelsSet.add(`${item.jsonData.spec.key}=${item.jsonData.spec.value}`);
    }
  });
  const labelsArray = Array.from(labelsSet).sort();
  const patchData = { data: { labels: JSON.stringify(labelsArray) } };
  return configMapItem.patch(patchData);
}
```

---

#### 2.3.7 设备

##### 功能描述

⚠️ **当前状态**: 占位实现，功能待开发

管理物理设备或特殊硬件资源，如 GPU、FPGA、RDMA 设备等。设备管理功能允许用户将集群中的物理设备分配给云服务器使用，实现硬件加速和专用设备访问。

**核心功能**:

- 查看集群中的物理设备清单
- 将设备分配给云服务器
- 管理设备的分配状态和绑定关系
- 支持多种设备类型（GPU、FPGA、智能网卡等）

##### 功能清单

| 功能         | 操作   | 状态      | 说明                     |
| ------------ | ------ | --------- | ------------------------ |
| 列表展示     | READ   | ⏳ 待实现 | 展示所有可用设备         |
| 创建设备记录 | CREATE | ⏳ 待实现 | 注册新的物理设备         |
| 删除设备记录 | DELETE | ⏳ 待实现 | 删除设备记录             |
| 分配设备     | UPDATE | ⏳ 待实现 | 将设备分配给指定云服务器 |
| 释放设备     | UPDATE | ⏳ 待实现 | 从云服务器释放设备       |
| 查看设备详情 | READ   | ⏳ 待实现 | 查看设备规格和状态       |

##### CRD 资源

- **资源名称**: `devices.kubevirt.io` 或自定义 Device CRD
- **标签选择器**: `cloud.res.type=device`

##### 数据结构

**Device 资源**:

```yaml
apiVersion: cloud.io/v1
kind: Device
metadata:
  name: device-001
  labels:
    cloud.res.type: device
    device.type: gpu
    device.vendor: nvidia
spec:
  deviceType: gpu
  deviceModel: NVIDIA A100
  deviceID: 10de:20b0
  nodeName: worker-node-1
  capacity:
    memory: 40Gi
    compute: 6912
  status:
    state: available # available/allocated/maintenance
    allocatedTo: '' # 绑定的 Pod/实例名称
```

##### 表单字段

**设备字段**:

| 字段     | 类型   | 必填 | 说明                           |
| -------- | ------ | ---- | ------------------------------ |
| 资源 ID  | text   | 是   | 格式: device-xxxxxxxxx         |
| 资源名称 | text   | 是   | 显示名称                       |
| 资源描述 | text   | 否   | 描述信息                       |
| 设备类型 | select | 是   | gpu/fpga/rdma/nic/other        |
| 设备型号 | text   | 是   | 如 NVIDIA A100、Intel FPGA     |
| 设备 ID  | text   | 是   | PCI ID，如 10de:20b0           |
| 所在节点 | select | 是   | 选择设备所在的 Kubernetes 节点 |
| 内存容量 | text   | 否   | 设备内存，如 40Gi              |
| 计算单元 | number | 否   | CUDA 核心数或计算单元数        |

##### 用户场景

| 场景         | 描述                                        |
| ------------ | ------------------------------------------- |
| GPU 加速计算 | 为机器学习工作负载分配 GPU 设备             |
| FPGA 加速    | 为特定计算任务分配 FPGA 设备进行硬件加速    |
| RDMA 网络    | 分配 RDMA 设备用于高性能网络通信            |
| 智能网卡卸载 | 使用智能网卡进行网络功能卸载，降低 CPU 负载 |
| 设备监控     | 查看设备使用状态和健康情况                  |

##### 交互流程

```
用户进入设备列表 → 点击创建设备 → 填写设备信息（类型、型号、节点）
→ 保存 → 设备注册到集群 → 创建云服务器时可选择挂载设备
```

##### 与云服务器的关联

创建云服务器时，可以通过以下方式挂载设备：

```yaml
apiVersion: v1
kind: Pod
spec:
  containers:
    - name: cloud-instance
      resources:
        limits:
          nvidia.com/gpu: 1 # 请求 1 个 GPU
  nodeSelector:
    kubernetes.io/hostname: worker-node-1 # 指定设备所在节点
```

---

### 2.4 存储模块 (Storage)

#### 2.4.1 硬盘

##### 功能描述

⚠️ **当前状态**: 占位实现，功能待开发

管理云硬盘（块存储）资源，为云服务器提供持久化存储能力。云硬盘可以独立于云服务器生命周期进行管理，支持动态挂载/卸载到不同的云服务器实例。

**核心功能**:

- 创建和管理云硬盘（基于 PVC/StorageClass）
- 支持多种存储类型（SSD、HDD 等）
- 硬盘挂载/卸载到云服务器
- 硬盘扩容和快照管理

##### 功能清单

| 功能     | 操作   | 状态      | 说明                   |
| -------- | ------ | --------- | ---------------------- |
| 列表展示 | READ   | ⏳ 待实现 | 展示所有云硬盘         |
| 创建硬盘 | CREATE | ⏳ 待实现 | 创建新的云硬盘         |
| 删除硬盘 | DELETE | ⏳ 待实现 | 删除云硬盘             |
| 挂载硬盘 | UPDATE | ⏳ 待实现 | 将硬盘挂载到云服务器   |
| 卸载硬盘 | UPDATE | ⏳ 待实现 | 从云服务器卸载硬盘     |
| 扩容硬盘 | UPDATE | ⏳ 待实现 | 增加硬盘容量           |
| 创建快照 | CREATE | ⏳ 待实现 | 创建硬盘快照           |
| 查看详情 | READ   | ⏳ 待实现 | 查看硬盘详细信息和状态 |

##### CRD 资源

- **资源类型**: `PersistentVolumeClaim` (Kubernetes 原生资源)
- **标签选择器**: `cloud.res.type=disk`

##### 数据结构

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: disk-xxxxxxxxx
  labels:
    cloud.res.type: disk
  annotations:
    cloudResName: 'Data Disk 1'
    cloudResDesc: 'Application data storage'
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 100Gi
  storageClassName: standard-ssd
status:
  phase: Bound
  capacity:
    storage: 100Gi
```

##### 表单字段

| 字段     | 类型   | 必填 | 说明                                     |
| -------- | ------ | ---- | ---------------------------------------- |
| 资源 ID  | text   | 是   | 格式: disk-xxxxxxxxx                     |
| 资源名称 | text   | 是   | 显示名称                                 |
| 资源描述 | text   | 否   | 描述信息                                 |
| 容量     | number | 是   | 存储容量（GB）                           |
| 存储类型 | select | 是   | 选择 StorageClass（SSD/HDD）             |
| 访问模式 | select | 是   | ReadWriteOnce/ReadOnlyMany/ReadWriteMany |

##### 用户场景

| 场景       | 描述                                         |
| ---------- | -------------------------------------------- |
| 数据持久化 | 为云服务器提供独立于实例生命周期的持久化存储 |
| 数据迁移   | 将硬盘从一台云服务器卸载并挂载到另一台       |
| 容量扩展   | 根据业务需求动态扩展硬盘容量                 |
| 数据备份   | 创建硬盘快照用于数据备份和恢复               |

---

#### 2.4.2 备份

##### 功能描述

⚠️ **当前状态**: 占位实现，功能待开发

管理云资源备份，支持对云服务器、硬盘等资源进行备份和恢复操作。备份功能确保数据安全，支持灾难恢复和业务连续性。

**核心功能**:

- 创建云服务器和硬盘的备份
- 管理备份策略（定时备份）
- 从备份恢复资源
- 备份链管理（全量/增量备份）

##### 功能清单

| 功能         | 操作   | 状态      | 说明               |
| ------------ | ------ | --------- | ------------------ |
| 列表展示     | READ   | ⏳ 待实现 | 展示所有备份       |
| 创建备份     | CREATE | ⏳ 待实现 | 手动创建资源备份   |
| 删除备份     | DELETE | ⏳ 待实现 | 删除备份           |
| 恢复备份     | UPDATE | ⏳ 待实现 | 从备份恢复资源     |
| 配置备份策略 | CREATE | ⏳ 待实现 | 设置定时自动备份   |
| 查看备份详情 | READ   | ⏳ 待实现 | 查看备份信息和状态 |

##### CRD 资源

- **资源类型**: 自定义 CRD（如 `VolumeSnapshot` 或自定义 Backup CRD）
- **标签选择器**: `cloud.res.type=backup`

##### 用户场景

| 场景       | 描述                         |
| ---------- | ---------------------------- |
| 数据保护   | 定期备份关键业务数据         |
| 灾难恢复   | 在故障时从备份快速恢复业务   |
| 版本回滚   | 恢复到之前的资源状态         |
| 跨环境迁移 | 通过备份将资源迁移到其他集群 |

---

#### 2.4.3 共享存储

##### 功能描述

⚠️ **当前状态**: 占位实现，功能待开发

管理共享存储资源，提供多个云服务器可以同时访问的存储空间。共享存储适用于需要多节点共享数据的场景，如分布式应用、集群文件系统等。

**核心功能**:

- 创建和管理共享存储（NFS、CephFS 等）
- 配置访问权限和挂载点
- 多实例同时读写访问
- 存储配额管理

##### 功能清单

| 功能         | 操作   | 状态      | 说明                 |
| ------------ | ------ | --------- | -------------------- |
| 列表展示     | READ   | ⏳ 待实现 | 展示所有共享存储     |
| 创建共享存储 | CREATE | ⏳ 待实现 | 创建新的共享存储     |
| 删除共享存储 | DELETE | ⏳ 待实现 | 删除共享存储         |
| 配置访问权限 | UPDATE | ⏳ 待实现 | 设置哪些实例可以访问 |
| 扩容存储     | UPDATE | ⏳ 待实现 | 增加共享存储容量     |
| 查看挂载信息 | READ   | ⏳ 待实现 | 查看挂载点和访问信息 |

##### CRD 资源

- **资源类型**: `PersistentVolumeClaim` 或自定义 CRD
- **访问模式**: `ReadWriteMany`
- **标签选择器**: `cloud.res.type=shared-storage`

##### 用户场景

| 场景     | 描述                           |
| -------- | ------------------------------ |
| 共享数据 | 多个云服务器共享访问同一数据集 |
| 集群应用 | 为分布式应用提供共享存储后端   |
| 内容分发 | 共享静态资源供多个实例访问     |
| 协作环境 | 团队共享工作空间和文件         |

---

#### 2.4.4 内网 DNS

##### 功能描述

⚠️ **当前状态**: 占位实现，功能待开发

管理内网 DNS 服务，为 VPC 内的资源提供域名解析服务。内网 DNS 允许用户使用自定义域名访问云服务器、负载均衡器等资源，而无需记住 IP 地址。

**核心功能**:

- 创建和管理私有 DNS 区域（Zone）
- 添加 DNS 记录（A、AAAA、CNAME、PTR 等）
- 将 DNS 区域关联到 VPC
- 支持 DNS 转发和递归解析
- DNS 记录的生命周期管理

##### 功能清单

| 功能          | 操作   | 状态      | 说明                    |
| ------------- | ------ | --------- | ----------------------- |
| 列表展示      | READ   | ⏳ 待实现 | 展示所有 DNS 区域       |
| 创建 DNS 区域 | CREATE | ⏳ 待实现 | 创建新的私有 DNS 区域   |
| 删除 DNS 区域 | DELETE | ⏳ 待实现 | 删除 DNS 区域           |
| 添加 DNS 记录 | CREATE | ⏳ 待实现 | 添加域名解析记录        |
| 删除 DNS 记录 | DELETE | ⏳ 待实现 | 删除域名解析记录        |
| 修改 DNS 记录 | UPDATE | ⏳ 待实现 | 修改域名解析记录        |
| 关联 VPC      | UPDATE | ⏳ 待实现 | 将 DNS 区域关联到 VPC   |
| 查看解析详情  | READ   | ⏳ 待实现 | 查看 DNS 区域和记录详情 |

##### CRD 资源

- **资源类型**: 自定义 CRD（如 `DNSZone`、`DNSRecord`）
- **标签选择器**: `cloud.res.type=private-dns`

##### 数据结构

**DNS 区域**:

```yaml
apiVersion: cloud.io/v1
kind: DNSZone
metadata:
  name: private-zone-001
  labels:
    cloud.res.type: private-dns
spec:
  zoneName: 'internal.example.com'
  vpcs:
    - vpc-001
    - vpc-002
  description: 'Internal DNS zone'
```

**DNS 记录**:

```yaml
apiVersion: cloud.io/v1
kind: DNSRecord
metadata:
  name: web-server-record
  labels:
    cloud.res.type: private-dns
    cloud.dns.zone: private-zone-001
spec:
  zone: 'internal.example.com'
  name: 'web'
  type: A
  ttl: 300
  records:
    - 192.168.1.10
    - 192.168.1.11
```

##### 表单字段

**DNS 区域字段**:

| 字段     | 类型        | 必填 | 说明                              |
| -------- | ----------- | ---- | --------------------------------- |
| 资源 ID  | text        | 是   | 格式: dns-zone-xxxxxxxxx          |
| 区域名称 | text        | 是   | DNS 域名，如 internal.example.com |
| 关联 VPC | multiSelect | 是   | 选择关联的 VPC 列表               |
| 描述     | text        | 否   | 区域描述                          |

**DNS 记录字段**:

| 字段     | 类型       | 必填 | 说明                        |
| -------- | ---------- | ---- | --------------------------- |
| 记录名称 | text       | 是   | 主机名，如 web、db          |
| 记录类型 | select     | 是   | A/AAAA/CNAME/PTR/TXT/SRV/MX |
| TTL      | number     | 是   | 生存时间（秒）              |
| 记录值   | text/array | 是   | IP 地址或目标域名           |

##### 用户场景

| 场景     | 描述                                               |
| -------- | -------------------------------------------------- |
| 服务发现 | 使用域名访问内部服务，如 web.internal.example.com  |
| 负载均衡 | 为负载均衡器配置 DNS 名称，实现流量分发            |
| 环境隔离 | 不同环境使用不同的 DNS 区域，如 dev、staging、prod |
| 动态解析 | 实例 IP 变化时自动更新 DNS 记录                    |

---

### 2.5 访问控制模块 (Access Control)

#### 2.5.1 安全组

##### 功能描述

管理安全组及入站/出站规则。安全组是一种虚拟防火墙，用于控制云服务器实例的入站和出站流量。每个安全组包含一组规则，定义允许或拒绝的流量类型。

**核心功能**:

- 创建和管理安全组
- 配置入站规则（控制进入实例的流量）
- 配置出站规则（控制离开实例的流量）
- 支持按优先级、协议、端口、IP 地址等维度定义规则
- 安全组规则批量管理（添加/删除/应用）

**重要说明**: 安全组规则不是独立的 Kubernetes CRD 资源，而是 SecurityGroup 资源中 `spec.ingressRules` 和 `spec.egressRules` 字段的虚拟化展示。每条规则被虚拟为一个独立的对象进行管理，最终通过 SecurityGroup 的 patch 操作使配置生效。

##### CRD 资源定义

| 属性     | 值                           |
| -------- | ---------------------------- |
| 资源名称 | `security-groups.kubeovn.io` |
| API 版本 | `kubeovn.io/v1`              |
| 作用域   | Cluster（集群级别）          |

##### 数据来源与存储机制

| 层级     | 说明                                                                      |
| -------- | ------------------------------------------------------------------------- |
| 数据来源 | SecurityGroup 资源的 `spec.ingressRules` 和 `spec.egressRules`            |
| 存储位置 | 数据实际存储在 SecurityGroup CRD 中，非独立资源                           |
| 虚拟对象 | 每条规则被虚拟为 `SGRule` 对象                                            |
| 生效方式 | 修改后通过 `sg.patch({ spec: { ingressRules/egressRules: [...] } })` 生效 |

##### 功能清单

| 功能         | 操作   | 说明                           |
| ------------ | ------ | ------------------------------ |
| 列表展示     | READ   | 展示所有安全组列表             |
| 创建安全组   | CREATE | 创建新的安全组                 |
| 删除安全组   | DELETE | 删除安全组（需验证是否被使用） |
| 编辑安全组   | UPDATE | 修改安全组名称、描述等属性     |
| 添加入站规则 | CREATE | 添加新的入站规则               |
| 删除入站规则 | DELETE | 删除入站规则                   |
| 添加出站规则 | CREATE | 添加新的出站规则               |
| 删除出站规则 | DELETE | 删除出站规则                   |
| 应用规则变更 | UPDATE | 将规则变更应用到安全组         |
| 查看详情     | READ   | 查看安全组详细信息及规则列表   |

---

##### 列表展示字段

| 字段路径                             | 显示名称     | 说明               |
| ------------------------------------ | ------------ | ------------------ |
| `.metadata.name`                     | 资源 ID      | 可点击跳转详情页   |
| `.metadata.annotations.cloudResName` | 资源名称     | 用户定义的显示名称 |
| `.metadata.annotations.cloudResDesc` | 资源描述     | 资源说明           |
| `.spec.allowSameGroupTraffic`        | 允许同组流量 | true/false         |
| `.spec.ingressRules`                 | 入站规则数   | 入站规则数量       |
| `.spec.egressRules`                  | 出站规则数   | 出站规则数量       |
| `.metadata.creationTimestamp`        | 创建时间     | 相对时间格式显示   |

---

##### 创建表单字段

###### 用户填写字段

| 字段路径                              | 显示名称     | 输入类型 | 必填 | 验证规则                          | 说明                       |
| ------------------------------------- | ------------ | -------- | ---- | --------------------------------- | -------------------------- |
| `$.metadata.name`                     | 资源 ID      | text     | 是   | 前缀 `sg-`，10-20 字符，字母数字- | 自动生成，用户可修改       |
| `$.metadata.annotations.cloudResName` | 资源名称     | text     | 是   | 3-20 字符                         | 用户定义的显示名称         |
| `$.metadata.annotations.cloudResDesc` | 资源描述     | textarea | 否   | 最多 500 字符                     | 资源说明                   |
| `$.spec.allowSameGroupTraffic`        | 允许同组流量 | select   | 是   | true/false                        | 是否允许同安全组内实例互通 |

###### 自动设置字段

| 字段路径                             | 设置值           | 说明         |
| ------------------------------------ | ---------------- | ------------ |
| `$.apiVersion`                       | `kubeovn.io/v1`  | API 版本     |
| `$.kind`                             | `SecurityGroup`  | 资源类型     |
| `$.metadata.labels.[cloud.res.type]` | `security-group` | 资源类型标识 |

---

##### 详情页展示

###### 1. 基础信息

| 字段路径                             | 显示名称     | 说明               |
| ------------------------------------ | ------------ | ------------------ |
| `.metadata.name`                     | 资源 ID      | 安全组唯一标识     |
| `.metadata.annotations.cloudResName` | 资源名称     | 用户定义的显示名称 |
| `.metadata.annotations.cloudResDesc` | 资源描述     | 资源说明           |
| `.metadata.creationTimestamp`        | 创建时间     | 资源创建时间       |
| `.spec.allowSameGroupTraffic`        | 允许同组流量 | true/false         |

###### 2. 入站规则列表

| 字段路径              | 显示名称     | 说明                  |
| --------------------- | ------------ | --------------------- |
| `.spec.priority`      | 优先级       | 数字越小优先级越高    |
| `.spec.protocol`      | 协议         | all/tcp/udp/icmp      |
| `.spec.policy`        | 策略         | allow/deny            |
| `.spec.remoteType`    | 远程类型     | address/securityGroup |
| `.spec.remoteAddress` | 远程地址     | IP 或 CIDR            |
| `.spec.portRangeMin`  | 端口范围最小 | 起始端口              |
| `.spec.portRangeMax`  | 端口范围最大 | 结束端口              |
| `.spec.status`        | 状态         | new/available/deleted |

###### 3. 出站规则列表

字段同入站规则列表。

---

##### 安全组规则字段定义

| 字段路径               | 显示名称     | 输入类型 | 必填 | 验证规则              | 说明                      |
| ---------------------- | ------------ | -------- | ---- | --------------------- | ------------------------- |
| `$.spec.priority`      | 优先级       | number   | 是   | 1-1000                | 数字越小优先级越高        |
| `$.spec.protocol`      | 协议         | select   | 是   | all/tcp/udp/icmp      | 协议类型                  |
| `$.spec.policy`        | 策略         | select   | 是   | allow/deny            | 允许或拒绝                |
| `$.spec.remoteType`    | 远程类型     | select   | 是   | address/securityGroup | 地址类型                  |
| `$.spec.remoteAddress` | 远程地址     | text     | 条件 | IP 或 CIDR 格式       | remoteType=address 时必填 |
| `$.spec.portRangeMin`  | 端口范围最小 | number   | 否   | 1-65535               | 起始端口                  |
| `$.spec.portRangeMax`  | 端口范围最大 | number   | 否   | 1-65535               | 结束端口                  |

---

##### 规则状态

| 状态值      | 显示颜色 | 说明                   |
| ----------- | -------- | ---------------------- |
| `new`       | 绿色     | 新增规则，待保存       |
| `available` | 蓝色     | 已生效规则             |
| `deleted`   | 红色     | 待删除规则，保存后移除 |

---

##### 删除验证规则

- 检查安全组是否被云服务器实例使用
- 如正在使用，阻止删除并提示："安全组正在使用中，无法删除"

---

##### 关键代码逻辑

```typescript
// 从 SecurityGroup 提取规则列表
function getRuleList(sgItem, ruleList, startIndex = 0, status = 'available') {
  const ruleObjList = [];
  const sgName = sgItem.metadata.name;

  ruleList.forEach((ruleItem, index) => {
    const ruleObj = JSON.parse(JSON.stringify(SGRuleTemplate));
    ruleObj.metadata.name = sgName + '-' + (index + startIndex);
    ruleObj.spec.ipVersion = 'ipv4';
    ruleObj.spec.protocol = ruleItem['protocol'] || '';
    ruleObj.spec.priority = Number(ruleItem['priority']) || 0;
    ruleObj.spec.remoteType = 'address';
    ruleObj.spec.remoteAddress = ruleItem['remoteAddress'] || '';
    ruleObj.spec.portRangeMin = Number(ruleItem['portRangeMin']) || 0;
    ruleObj.spec.portRangeMax = Number(ruleItem['portRangeMax']) || 0;
    ruleObj.spec.policy = ruleItem['policy'] || 'allow';
    ruleObj.spec.status = status;
    ruleObjList.push(ruleObj);
  });

  return ruleObjList;
}

// 保存规则到 SecurityGroup
function sgRulesPath(sgItem, ingressItems, egressItems) {
  const ingressRules = ingressItems
    .filter(item => item.spec.status !== 'deleted')
    .map(item => ({
      ipVersion: item.spec.ipVersion,
      protocol: item.spec.protocol,
      priority: item.spec.priority,
      remoteType: item.spec.remoteType,
      remoteAddress: item.spec.remoteAddress,
      portRangeMin: item.spec.portRangeMin,
      portRangeMax: item.spec.portRangeMax,
      policy: item.spec.policy,
    }));

  const egressRules = egressItems
    .filter(item => item.spec.status !== 'deleted')
    .map(item => ({
      ipVersion: item.spec.ipVersion,
      protocol: item.spec.protocol,
      priority: item.spec.priority,
      remoteType: item.spec.remoteType,
      remoteAddress: item.spec.remoteAddress,
      portRangeMin: item.spec.portRangeMin,
      portRangeMax: item.spec.portRangeMax,
      policy: item.spec.policy,
    }));

  return sgItem.patch({
    spec: {
      ingressRules,
      egressRules,
    },
  });
}
```

---

#### 2.5.2 网络访问控制

##### 功能描述

⚠️ **当前状态**: 占位实现，功能待开发

管理网络访问控制列表（ACL），提供基于子网的网络流量控制。与安全组不同，ACL 在子网级别控制流量，可以设置允许或拒绝规则来控制进出子网的流量。

**核心功能**:

- 创建和管理 ACL 规则组
- 将 ACL 绑定到子网
- 配置入站和出站规则
- 支持规则的优先级排序

##### 功能清单

| 功能         | 操作   | 状态      | 说明                   |
| ------------ | ------ | --------- | ---------------------- |
| 列表展示     | READ   | ⏳ 待实现 | 展示所有 ACL 规则组    |
| 创建 ACL     | CREATE | ⏳ 待实现 | 创建新的 ACL 规则组    |
| 删除 ACL     | DELETE | ⏳ 待实现 | 删除 ACL 规则组        |
| 管理入站规则 | UPDATE | ⏳ 待实现 | 添加/删除/修改入站规则 |
| 管理出站规则 | UPDATE | ⏳ 待实现 | 添加/删除/修改出站规则 |
| 绑定子网     | UPDATE | ⏳ 待实现 | 将 ACL 绑定到指定子网  |
| 解绑子网     | UPDATE | ⏳ 待实现 | 从子网解绑 ACL         |

##### CRD 资源

- **资源名称**: `subnets.kubeovn.io` (通过 `spec.acls` 字段配置)
- **标签选择器**: `cloud.res.type=acl` (如需要独立 CRD)

##### 数据结构

**ACL 规则组**:

```yaml
apiVersion: kubeovn.io/v1
kind: Subnet # 或独立的 ACL CRD
metadata:
  name: subnet-with-acl
spec:
  acls:
    - direction: ingress # 或 egress
      priority: 1000
      match:
        ipVersion: ipv4
        protocol: tcp
        srcIp: 0.0.0.0/0
        dstPort: 80
      action: allow
```

##### 表单字段

**ACL 规则组字段**:

| 字段     | 类型   | 必填 | 说明                |
| -------- | ------ | ---- | ------------------- |
| 资源 ID  | text   | 是   | 格式: acl-xxxxxxxxx |
| 资源名称 | text   | 是   | 显示名称            |
| 资源描述 | text   | 否   | 描述信息            |
| 关联子网 | select | 是   | 选择要绑定的子网    |

**ACL 规则字段**:

| 字段         | 类型   | 必填 | 说明                          |
| ------------ | ------ | ---- | ----------------------------- |
| 方向         | select | 是   | ingress(入站) / egress(出站)  |
| 优先级       | number | 是   | 1-1000，数字越小优先级越高    |
| IP 版本      | select | 是   | ipv4 / ipv6                   |
| 协议         | select | 是   | all / tcp / udp / icmp        |
| 源 IP 地址   | text   | 否   | IP 或 CIDR，如 192.168.1.0/24 |
| 目标 IP 地址 | text   | 否   | IP 或 CIDR                    |
| 源端口范围   | text   | 否   | 如 80 或 80-443               |
| 目标端口范围 | text   | 否   | 如 80 或 80-443               |
| 动作         | select | 是   | allow(允许) / drop(丢弃)      |

##### 用户场景

| 场景         | 描述                                                  |
| ------------ | ----------------------------------------------------- |
| 子网隔离     | 通过 ACL 规则限制不同子网之间的访问                   |
| 端口访问控制 | 限制特定端口的入站/出站流量，如仅允许 80/443 端口入站 |
| IP 白名单    | 配置只允许特定 IP 段访问子网内的资源                  |
| 安全加固     | 默认拒绝所有流量，仅开放必要的端口和 IP               |

##### 交互流程

```
用户进入 ACL 列表 → 点击创建 → 填写 ACL 基本信息 → 添加入站/出站规则
→ 选择关联子网 → 保存 → ACL 生效
```

---

### 2.6 BOSS 管理模块

#### 2.6.1 基础网络

##### 功能描述

⚠️ **当前状态**: 占位实现，功能待开发

管理基础网络配置，提供底层网络基础设施的管理能力。基础网络通常用于管理物理网络接口、VLAN 配置、物理网络与虚拟网络的映射关系等。

**核心功能**:

- 创建和管理 Provider Network（物理网络提供商）
- 配置 VLAN 和物理网络接口映射
- 管理物理网络与虚拟网络的连接
- 提供底层网络资源的监控和状态查看

##### 功能清单

| 功能               | 操作   | 状态      | 说明                             |
| ------------------ | ------ | --------- | -------------------------------- |
| 列表展示           | READ   | ⏳ 待实现 | 展示所有基础网络配置             |
| 创建 Provider 网络 | CREATE | ⏳ 待实现 | 创建新的物理网络提供商配置       |
| 删除 Provider 网络 | DELETE | ⏳ 待实现 | 删除物理网络提供商配置           |
| 配置 VLAN          | UPDATE | ⏳ 待实现 | 配置 VLAN 与物理接口的映射       |
| 查看网络状态       | READ   | ⏳ 待实现 | 查看物理网络的连接状态和统计信息 |
| 管理网络接口       | UPDATE | ⏳ 待实现 | 配置物理网络接口参数             |

##### CRD 资源

- **资源名称**: `provider-networks.kubeovn.io`
- **标签选择器**: `cloud.res.type=base-network`

##### 数据结构

**Provider Network**:

```yaml
apiVersion: kubeovn.io/v1
kind: ProviderNetwork
metadata:
  name: base-network-001
  labels:
    cloud.res.type: base-network
spec:
  defaultInterface: eth0
  exchangeLinkName: false
  excludeNodes: []
```

**VLAN 配置**:

```yaml
apiVersion: kubeovn.io/v1
kind: Vlan
metadata:
  name: vlan-100
  labels:
    cloud.res.type: base-network-vlan
spec:
  id: 100
  provider: base-network-001
```

##### 表单字段

**Provider Network 字段**:

| 字段       | 类型        | 必填 | 说明                            |
| ---------- | ----------- | ---- | ------------------------------- |
| 资源 ID    | text        | 是   | 格式: base-net-xxxxxxxxx        |
| 资源名称   | text        | 是   | 显示名称                        |
| 资源描述   | text        | 否   | 描述信息                        |
| 默认接口   | text        | 是   | 物理网络接口名，如 eth0、ens192 |
| 交换链接名 | boolean     | 否   | 是否交换链接名称                |
| 排除节点   | multiSelect | 否   | 选择不应用此网络的节点          |

**VLAN 字段**:

| 字段             | 类型   | 必填 | 说明                        |
| ---------------- | ------ | ---- | --------------------------- |
| 资源 ID          | text   | 是   | 格式: vlan-xxx              |
| VLAN ID          | number | 是   | VLAN 标识符 (1-4094)        |
| Provider Network | select | 是   | 选择所属的 Provider Network |
| 资源名称         | text   | 是   | 显示名称                    |
| 资源描述         | text   | 否   | 描述信息                    |

##### 用户场景

| 场景         | 描述                                             |
| ------------ | ------------------------------------------------ |
| 物理网络接入 | 配置物理网络接口，使虚拟网络能够访问外部物理网络 |
| VLAN 划分    | 通过 VLAN 实现网络的逻辑隔离                     |
| 多网卡管理   | 管理节点的多个物理网卡，分配给不同的虚拟网络使用 |
| 网络故障排查 | 查看物理网络状态，诊断网络连接问题               |

##### 交互流程

```
用户进入基础网络列表 → 点击创建 Provider Network
→ 填写网络接口配置 → 保存 → 创建 VLAN → 绑定 Provider Network → 完成
```

---

#### 2.6.2 EIP 组

##### 功能描述

管理弹性公网 IP（EIP）地址池组。EIP 组用于定义一组公网 IP 地址范围，这些 IP 可以被分配给 VPC 中的资源（如云服务器、负载均衡器等）用于访问公网。

**核心功能**:

- 创建和管理 EIP 地址池（基于 Subnet 实现）
- 配置 EIP 网段和网关
- 关联 EIP 接入点（VLAN）
- 查看 EIP 分配情况

**重要说明**: EIP 组基于 Kube-OVN 的 Subnet 资源实现，使用特殊的标签 `cloud.res.type=eip-group` 标识。

##### CRD 资源

- **资源类型**: `Subnet` (Kube-OVN CRD)
- **资源名称**: `subnets.kubeovn.io`
- **标签选择器**: `cloud.res.type=eip-group`

##### 数据结构

```yaml
apiVersion: kubeovn.io/v1
kind: Subnet
metadata:
  name: eipg-xxxxxxxxx
  labels:
    cloud.res.type: eip-group
  annotations:
    cloudResName: 'EIP Group 1'
    cloudResDesc: 'Production EIP pool'
spec:
  cidrBlock: 10.10.204.0/24 # EIP 网段
  gateway: 10.10.204.254 # 网关地址
  vlan: vlan-xxx # 关联的 VLAN（EIP 接入点）
  protocol: IPv4
  excludeIps:
    - 10.10.204.1..10.10.204.100 # 排除的 IP 范围
```

##### 功能清单

| 功能        | 操作   | 状态      | 说明                |
| ----------- | ------ | --------- | ------------------- |
| 列表展示    | READ   | ✅ 已实现 | 展示所有 EIP 组     |
| 创建 EIP 组 | CREATE | ✅ 已实现 | 创建新的 EIP 地址池 |
| 删除 EIP 组 | DELETE | ✅ 已实现 | 删除 EIP 地址池     |
| 编辑 EIP 组 | UPDATE | ✅ 已实现 | 修改 EIP 组配置     |
| 查看详情    | READ   | ✅ 已实现 | 查看 EIP 组详细信息 |

##### 表单字段定义

| 字段       | 类型   | 必填 | 说明                          |
| ---------- | ------ | ---- | ----------------------------- |
| 资源 ID    | text   | 是   | 格式: eipg-xxxxxxxxx          |
| 资源名称   | text   | 是   | 显示名称                      |
| 资源描述   | text   | 否   | 描述信息                      |
| EIP 网段   | text   | 是   | CIDR 格式，如 10.10.204.0/24  |
| 网关地址   | text   | 是   | IPv4 地址，如 10.10.204.254   |
| EIP 接入点 | select | 是   | 选择关联的 VLAN（EIP 接入点） |

##### 列表展示列定义

| 列名       | 数据路径                             | 说明             |
| ---------- | ------------------------------------ | ---------------- |
| 资源 ID    | `.metadata.name`                     | 链接到详情页     |
| 资源名称   | `.metadata.annotations.cloudResName` | 显示名称         |
| 资源描述   | `.metadata.annotations.cloudResDesc` | 描述信息         |
| EIP 网段   | `.spec.cidrBlock`                    | CIDR 格式网段    |
| 网关地址   | `.spec.gateway`                      | 网关 IP 地址     |
| EIP 接入点 | `.spec.vlan`                         | 关联的 VLAN 名称 |
| 创建时间   | `.metadata.creationTimestamp`        | 相对时间格式     |

##### 与其他模块的关联

| 关联模块   | 关联方式                          |
| ---------- | --------------------------------- |
| EIP 接入点 | 通过 `spec.vlan` 关联到 VLAN 资源 |
| 公网 IP    | 公网 IP 从 EIP 组的网段中分配     |
| VPC        | EIP 组可以关联到 VPC 用于公网访问 |

##### 用户场景

| 场景        | 描述                                  |
| ----------- | ------------------------------------- |
| 创建 EIP 池 | 定义一段公网 IP 地址范围供云平台使用  |
| 网络规划    | 为不同业务分配独立的 EIP 网段         |
| 接入点配置  | 将 EIP 组关联到物理网络接入点（VLAN） |
| IP 资源管理 | 查看 EIP 地址池的使用情况和剩余容量   |

##### 关键代码逻辑

```typescript
// EIP 接入点数据提供者
function EIPAccessPointProvider({ setResRecord, children }) {
  return (
    <CRIListProvider crdName="vlans.kubeovn.io" labelSelector="cloud.res.type=eip-access-point">
      {items => {
        const record = items.reduce((acc, item) => {
          acc[item.metadata.name] = `vlan ${item.metadata.labels['cloud.info.eip.vlan']}`;
          return acc;
        }, {});
        setResRecord({ 'vlans.kubeovn.io': record });
        return children;
      }}
    </CRIListProvider>
  );
}
```

---

#### 2.6.3 EIP 接入点

##### 功能描述

管理 EIP（弹性公网 IP）接入点配置。EIP 接入点定义了公网 IP 地址池与物理网络的连接点，通过 VLAN 实现公网流量接入到云平台。

**核心功能**:

- 展示所有 EIP 接入点（VLAN）
- 查看接入点的 VLAN ID 和配置信息
- 为 EIP 组提供接入点选择

**重要说明**: EIP 接入点基于 Kube-OVN 的 VLAN 资源实现，为只读展示。创建和配置需要在底层网络设备上完成。

##### CRD 资源

- **资源类型**: `Vlan` (Kube-OVN CRD)
- **资源名称**: `vlans.kubeovn.io`
- **标签选择器**: `cloud.res.type=eip-access-point`

##### 数据结构

```yaml
apiVersion: kubeovn.io/v1
kind: Vlan
metadata:
  name: ml1000001
  labels:
    cloud.res.type: eip-access-point
    cloud.info.eip.vlan: '1000' # VLAN ID
  annotations:
    cloudResName: 'EIP Access Point 1'
    cloudResDesc: 'Main uplink VLAN'
spec:
  id: 1000 # VLAN ID
  provider: provider-network-001 # 关联的 Provider Network
```

##### 功能清单

| 功能       | 操作   | 状态      | 说明                |
| ---------- | ------ | --------- | ------------------- |
| 列表展示   | READ   | ✅ 已实现 | 展示所有 EIP 接入点 |
| 查看详情   | READ   | ✅ 已实现 | 查看接入点详细信息  |
| 创建接入点 | CREATE | ⛔ 不支持 | 需在底层网络配置    |
| 删除接入点 | DELETE | ⛔ 不支持 | 需在底层网络配置    |

##### 列表展示列定义

| 列名     | 数据路径                                 | 说明                    |
| -------- | ---------------------------------------- | ----------------------- |
| 资源 ID  | `.metadata.name`                         | VLAN 资源名称           |
| VLAN ID  | `.metadata.labels.[cloud.info.eip.vlan]` | VLAN 标识符             |
| 资源名称 | `.metadata.annotations.cloudResName`     | 显示名称                |
| 资源描述 | `.metadata.annotations.cloudResDesc`     | 描述信息                |
| Provider | `.spec.provider`                         | 关联的 Provider Network |
| 创建时间 | `.metadata.creationTimestamp`            | 相对时间格式            |

##### 与其他模块的关联

| 关联模块         | 关联方式                                         |
| ---------------- | ------------------------------------------------ |
| EIP 组           | EIP 组通过 `spec.vlan` 关联到接入点              |
| Provider Network | 接入点通过 `spec.provider` 关联到物理网络        |
| 基础网络         | 接入点是基础网络（Provider Network）的 VLAN 配置 |

##### 用户场景

| 场景       | 描述                               |
| ---------- | ---------------------------------- |
| 查看接入点 | 查看可用的公网接入点及其 VLAN 配置 |
| EIP 组配置 | 创建 EIP 组时选择合适的接入点      |
| 网络规划   | 了解公网接入点的分布和配置         |

---

## 三、通用组件功能说明

### 3.1 表单系统

#### 3.1.1 功能描述

提供 JSON Path 驱动的动态表单系统，支持多种字段类型、验证规则、级联选择等。

#### 3.1.2 支持的字段类型

| 类型        | 说明         | 对应 Ant Design 组件   |
| ----------- | ------------ | ---------------------- |
| text        | 文本输入     | Input                  |
| number      | 数字输入     | InputNumber            |
| textarea    | 多行文本     | Input.TextArea         |
| boolean     | 布尔选择     | Switch / Select        |
| select      | 下拉选择     | Select                 |
| selectFetch | 动态加载下拉 | Select (异步)          |
| multiSelect | 多选         | Select (mode=multiple) |
| keyValue    | 键值对       | 自定义组件             |

#### 3.1.3 验证规则

| 规则名称  | 说明           | 参数        |
| --------- | -------------- | ----------- |
| required  | 必填验证       | -           |
| minLength | 最小长度       | min: number |
| maxLength | 最大长度       | max: number |
| email     | 邮箱格式       | -           |
| ipv4      | IPv4 地址格式  | -           |
| ipv4Cidr  | IPv4 CIDR 格式 | -           |
| port      | 端口号范围     | -           |
| hostname  | 主机名格式     | -           |
| custom    | 自定义验证     | 函数        |

#### 3.1.4 动态特性

| 特性         | 说明                             |
| ------------ | -------------------------------- |
| 级联选择     | 字段值依赖其他字段，动态加载选项 |
| 联动赋值     | 选择某值后自动填充其他字段       |
| 互斥字段     | 多个字段互斥，只能填写其中一个   |
| 动态禁用     | 根据表单值动态禁用字段           |
| 动态帮助文本 | 根据表单值动态显示帮助信息       |

#### 3.1.5 JSON 预览

- 支持实时预览生成的 JSON 数据
- 可开关预览功能
- 语法高亮显示

---

### 3.2 多行表单编辑器

#### 3.2.1 功能描述

用于批量添加多条相似数据，如端口规则、路由规则等。

#### 3.2.2 功能特性

| 特性          | 说明                   |
| ------------- | ---------------------- |
| 动态增删行    | 支持添加、删除多行数据 |
| 行内验证      | 每行独立验证           |
| 重复检测      | 检测指定字段的重复值   |
| 数据转换      | 输出时支持数据格式转换 |
| 最小/最大行数 | 限制行数范围           |

---

### 3.3 资源列表视图

#### 3.3.1 功能描述

通用的资源列表展示组件，支持表格、分页、排序、筛选、行操作等。

#### 3.3.2 功能特性

| 特性         | 说明                       |
| ------------ | -------------------------- |
| 自定义列定义 | 支持灵活配置表格列         |
| 行选择       | 支持单选、多选             |
| 行操作菜单   | 右键或操作按钮触发操作菜单 |
| 批量操作     | 支持批量删除等操作         |
| 分页         | 支持前端/后端分页          |
| 排序         | 支持列排序                 |
| 筛选         | 支持列筛选                 |

#### 3.3.3 列类型

| 类型       | 说明               |
| ---------- | ------------------ |
| string     | 普通文本           |
| number     | 数字               |
| local-link | 内部链接，跳转详情 |
| function   | 自定义渲染函数     |
| list       | 列表展示           |

---

### 3.4 创建资源对话框

#### 3.4.1 功能描述

通用的资源创建/编辑对话框，集成表单系统。

#### 3.4.2 功能特性

| 特性       | 说明               |
| ---------- | ------------------ |
| 表单集成   | 集成 JsonInputForm |
| JSON 预览  | 可选显示 JSON 预览 |
| 验证提示   | 实时验证反馈       |
| 操作进度   | 显示创建进度       |
| 错误处理   | 友好的错误提示     |
| 自定义尺寸 | 支持多种对话框尺寸 |

---

### 3.5 详情页组件

#### 3.5.1 功能描述

通用的资源详情展示组件，支持多 Tab 展示。

#### 3.5.2 功能特性

| 特性         | 说明                    |
| ------------ | ----------------------- |
| 基本信息卡片 | 展示资源基本信息        |
| 多 Tab 支持  | 复杂资源支持多 Tab 展示 |
| 关联资源展示 | 展示关联的资源列表      |
| 元数据展示   | 展示标签、注解等        |

---

### 3.6 数据提供者组件

#### 3.6.1 功能描述

封装 Kubernetes API 调用，提供数据给子组件使用。

#### 3.6.2 组件列表

| 组件                  | 说明                 |
| --------------------- | -------------------- |
| CRIListProvider       | 获取 CRD 资源列表    |
| CRIProvider           | 获取单个 CRD 资源    |
| ConfigMapProvider     | 获取 ConfigMap       |
| ConfigMapListProvider | 获取 ConfigMap 列表  |
| DataExtractor         | 数据提取并注入上下文 |
| BatchDataExtractor    | 批量数据提取         |

---

## 四、UI 界面设计规范

### 4.1 设计原则

参考青云（QingCloud）云平台界面风格，采用现代化、简洁、专业的云管理控制台设计。

### 4.2 整体布局

#### 4.2.1 页面结构

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 顶部导航栏 (Top Navigation)                                                  │
│ ├── Logo/品牌标识                                                            │
│ ├── 主导航菜单 (工作台、产品与服务、项目)                                     │
│ ├── 环境切换器 (Staging Sub)                                                 │
│ ├── 全局搜索框                                                               │
│ └── 用户操作区 (通知、企业、文档、资源、费用、工单、用户头像)                  │
├─────────────────────────────────────────────────────────────────────────────┤
│ 左侧边栏 (Sidebar)         │ 主内容区 (Main Content)                         │
│ ├── 模块标题 (计算基础服务)  │ ├── 面包屑/页面标题                             │
│ ├── 一级菜单 (计算、网络)    │ ├── 功能描述卡片                                │
│ │   └── 展开/收起图标        │ ├── 操作工具栏                                  │
│ ├── 二级菜单                │ ├── 资源列表/卡片视图                           │
│ │   ├── 图标 + 文字         │ └── 分页/统计信息                               │
│ │   └── 选中状态高亮        │                                                │
│ └── 关联服务                │                                                │
└─────────────────────────────┴────────────────────────────────────────────────┘
```

#### 4.2.2 侧边栏设计

**样式规范**:

- 宽度: 200px
- 背景色: #f5f5f5 (浅灰色)
- 选中项: 左侧绿色竖条 (4px) + 浅绿色背景
- 文字: 14px, 正常 #333, 选中 #1890ff
- 图标: 16px, 与文字同色

**菜单层级**:

```
计算基础服务 (标题, 16px, 加粗)
├── 计算 (一级菜单, 可展开)
│   └── 云服务器 (二级菜单)
├── 网络 (一级菜单, 默认展开)
│   ├── VPC 网络 (选中状态)
│   ├── 负载均衡器
│   ├── 私有网络
│   ├── 路由表
│   ├── 公网 IP
│   ├── NAT 网关
│   └── ...
└── 存储 (一级菜单)
    └── 硬盘
```

### 4.3 列表页设计

#### 4.3.1 页面头部

**功能描述卡片**:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ VPC 网络                                                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│ 专属私有网络 VPC 帮助您在公有云上构建出一个专属隔离的网络环境。在 VPC 网络    │
│ 内，您可以自定义 IP 地址范围，创建子网，并在子网内创建云服务器、数据库、      │
│ 大数据等各种云资源。您也可以通过管理路由器自定义更多高级管理功能。            │
│                                                                             │
│ 📄 使用指南                                                                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

- 背景: 白色卡片
- 圆角: 4px
- 阴影: 0 1px 2px rgba(0,0,0,0.1)
- 内边距: 20px
- 描述文字: 14px, #666

**操作工具栏**:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [刷新] [+ 创建 VPC 网络] [ID ▼] [标签] [IAM]          合计: 3  [10/页 ▼]     │
└─────────────────────────────────────────────────────────────────────────────┘
```

- 主操作按钮: 绿色背景 (#52c41a), 白色文字
- 次要按钮: 白色背景, 灰色边框
- 筛选器: 下拉选择器
- 统计信息: 右对齐, 灰色文字

#### 4.3.2 资源卡片列表

**卡片样式** (以 VPC 为例):

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 🟢 名称: vpc-kild (ID: rtr-3v26klkl) [复制图标] [更多操作 ▼]                  │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  IPv4 地址范围: 172.20.0.0/16 [搜索图标]    IPv6 地址范围: -                 │
│  公网IPv4: 192.168.9.203                    内网 IP: 10.34.1.25              │
│  基础网络: vxnet-fdjj2tz                    架构类型: X86                    │
│  内网域名别名: -                            类型: 小型                       │
│  标签: -                                    安全组: default security group   │
│  创建时间: 2025-09-19 17:23:37              所属资源池: NFV group            │
│                                             所属项目: -                      │
│                                                                             │
│  默认 VPC 网络: 否                              [查看详情 >]                 │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

**设计规范**:

- 卡片背景: 白色
- 圆角: 4px
- 阴影: 0 2px 8px rgba(0,0,0,0.08)
- 内边距: 20px
- 间距: 卡片之间 16px
- 状态点: 8px 圆形, 绿色 (#52c41a) 表示正常
- 名称: 16px, 加粗, #1890ff (可点击)
- ID: 14px, 灰色 (#999)
- 属性标签: 12px, 灰色 (#666)
- 属性值: 14px, #333, 链接为蓝色

**属性布局**:

- 采用 2-3 列网格布局
- 标签右对齐, 值左对齐
- 关键信息突出显示 (如 IP 地址)

### 4.4 详情页设计

#### 4.4.1 页面头部

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 🟢 名称: vpc-kild (ID: rtr-3v26klkl)              [✓ 应用修改] [更多操作 ▼]  │
├─────────────────────────────────────────────────────────────────────────────┤
│  IPv4 地址范围: 172.20.0.0/16 [查看更多...]                                  │
│  IPv6 地址范围: -                                                            │
│  标签: -                                                                     │
└─────────────────────────────────────────────────────────────────────────────┘
```

#### 4.4.2 Tab 导航

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [私有网络] [管理配置] [图形化] [消费记录] [操作日志] [监控] [配置备份] [告警] │
└─────────────────────────────────────────────────────────────────────────────┘
```

- 选中 Tab: 底部绿色下划线 (2px)
- 文字: 14px, 选中加粗
- 背景: 白色

#### 4.4.3 子资源列表 (以私有网络为例)

**子资源卡片**:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 私有网络: vxnet-ck2o [关闭 DHCP 服务]                                         │
├─────────────────────────────────────────────────────────────────────────────┤
│ 网络地址: 172.20.0.0/24    管理地址: 172.20.0.1                              │
│ 边界路由器地址: 172.20.0.254 [?]    范围: 172.20.0.2 - 172.20.0.254          │
├─────────────────────────────────────────────────────────────────────────────┤
│ [资源列表] [网络 ACL] [路由表] [虚拟 IP]                                      │
├─────────────────────────────────────────────────────────────────────────────┤
│ [刷新] [+ 创建资源 ▼] [搜索框]                              合计: 7  [10/页] │
├─────────────────────────────────────────────────────────────────────────────┤
│ 类型      │ ID           │ 名称                │ 角色           │ 状态     │
│ ──────────┼──────────────┼─────────────────────┼────────────────┼──────────│
│ 集群      │ c1-pt75kydm  │ QingCloud MySQL Plus│ maininstance   │ 🟢 活跃  │
│ 云服务器  │ i-7ykdodwg   │ s3对象存储          │ -              │ 🟡 已关机│
│ 云服务器  │ i-dmip7fb6   │ -                   │ -              │ 🟢 运行中│
└───────────┴──────────────┴─────────────────────┴────────────────┴──────────┘
```

### 4.5 表格设计

#### 4.5.1 表格样式

- 表头背景: #fafafa
- 表头文字: 14px, 加粗, #333
- 行高: 48px
- 行分隔线: 1px solid #f0f0f0
- 悬停效果: 背景色 #f5f5f5
- 文字: 14px, #333

#### 4.5.2 状态标识

| 状态   | 颜色 | 样式        |
| ------ | ---- | ----------- |
| 活跃   | 绿色 | 🟢 绿色圆点 |
| 运行中 | 绿色 | 🟢 绿色圆点 |
| 已关机 | 黄色 | 🟡 黄色圆点 |
| 错误   | 红色 | 🔴 红色圆点 |
| 创建中 | 蓝色 | 🔵 蓝色圆点 |

### 4.6 按钮设计

#### 4.6.1 按钮类型

| 类型     | 背景色  | 文字色  | 用途           |
| -------- | ------- | ------- | -------------- |
| 主按钮   | #52c41a | 白色    | 创建、保存     |
| 次按钮   | 白色    | #333    | 取消、返回     |
| 危险按钮 | #ff4d4f | 白色    | 删除、解绑     |
| 链接按钮 | 透明    | #1890ff | 查看详情、编辑 |

#### 4.6.2 按钮尺寸

| 尺寸 | 高度 | 内边距 | 字体大小 |
| ---- | ---- | ------ | -------- |
| 大   | 40px | 0 24px | 14px     |
| 默认 | 32px | 0 16px | 14px     |
| 小   | 24px | 0 12px | 12px     |

### 4.7 表单设计

#### 4.7.1 表单布局

- 标签右对齐, 宽度 120px
- 输入框左对齐, 宽度 320px (小) / 480px (中) / 100% (大)
- 行间距: 24px
- 必填项: 标签前红色星号 (\*)

#### 4.7.2 输入框样式

- 高度: 32px
- 边框: 1px solid #d9d9d9
- 圆角: 4px
- 聚焦: 边框色 #1890ff, 阴影 0 0 0 2px rgba(24,144,255,0.2)

### 4.8 颜色规范

#### 4.8.1 主色调

| 用途   | 色值    | 说明           |
| ------ | ------- | -------------- |
| 主色   | #1890ff | 链接、选中状态 |
| 成功色 | #52c41a | 成功、创建按钮 |
| 警告色 | #faad14 | 警告、关机状态 |
| 错误色 | #ff4d4f | 错误、删除按钮 |
| 信息色 | #1890ff | 提示信息       |

#### 4.8.2 中性色

| 用途     | 色值    | 说明         |
| -------- | ------- | ------------ |
| 标题文字 | #333333 | 主要文字     |
| 正文文字 | #666666 | 次要文字     |
| 辅助文字 | #999999 | 占位符、说明 |
| 边框色   | #d9d9d9 | 分割线、边框 |
| 背景色   | #f5f5f5 | 页面背景     |
| 卡片背景 | #ffffff | 卡片、弹窗   |

### 4.9 响应式设计

#### 4.9.1 断点设置

| 断点 | 宽度范围        | 布局调整     |
| ---- | --------------- | ------------ |
| 大屏 | ≥ 1440px        | 默认布局     |
| 中屏 | 1280px - 1439px | 侧边栏可收起 |
| 小屏 | 1024px - 1279px | 卡片单列布局 |
| 平板 | 768px - 1023px  | 隐藏侧边栏   |

---

## 五、非功能性需求

### 5.1 性能需求

| 指标                  | 要求         |
| --------------------- | ------------ |
| 首页加载时间          | ≤ 3 秒       |
| 列表页加载时间        | ≤ 2 秒       |
| 表单提交响应时间      | ≤ 1 秒       |
| 大数据量列表（1000+） | 支持虚拟滚动 |
| 内存占用              | ≤ 200MB      |

### 5.2 兼容性需求

| 类型       | 要求                                          |
| ---------- | --------------------------------------------- |
| 浏览器     | Chrome 90+, Firefox 88+, Safari 14+, Edge 90+ |
| 屏幕分辨率 | 最小 1280x720，响应式布局                     |
| Kubernetes | 1.20+                                         |
| Kube-OVN   | 1.10+                                         |

### 5.3 安全性需求

| 需求     | 说明                              |
| -------- | --------------------------------- |
| 认证集成 | 复用 Headlamp/Kubernetes 认证机制 |
| 权限控制 | 基于 RBAC 的操作权限控制          |
| 数据传输 | HTTPS 加密传输                    |
| 敏感信息 | 不在前端存储敏感信息              |
| 操作审计 | 记录关键操作日志                  |

### 5.4 可用性需求

| 需求     | 说明                  |
| -------- | --------------------- |
| 国际化   | 支持中文、英文        |
| 无障碍   | 符合 WCAG 2.1 AA 标准 |
| 错误提示 | 友好的错误信息提示    |
| 帮助文档 | 提供操作指引          |

### 4.5 可维护性需求

| 需求     | 说明                      |
| -------- | ------------------------- |
| 代码规范 | 遵循 ESLint/Prettier 规范 |
| 类型安全 | TypeScript 严格模式       |
| 单元测试 | 核心功能测试覆盖率 ≥ 80%  |
| 文档完善 | 组件文档、API 文档        |

---

## 六、优化建议

### 6.1 功能增强建议

#### 6.1.1 批量操作增强

| 建议     | 说明                            |
| -------- | ------------------------------- |
| 批量创建 | 支持通过 YAML/JSON 批量导入资源 |
| 批量编辑 | 支持批量修改资源属性            |
| 操作队列 | 支持批量操作排队执行，显示进度  |

#### 6.1.2 资源拓扑图

| 建议     | 说明                                 |
| -------- | ------------------------------------ |
| 网络拓扑 | 可视化展示 VPC、子网、实例的网络关系 |
| 依赖关系 | 展示资源间的依赖关系图               |
| 实时状态 | 拓扑图中显示资源实时状态             |

#### 6.1.3 监控集成

| 建议     | 说明                         |
| -------- | ---------------------------- |
| 资源监控 | 集成 Prometheus 监控数据展示 |
| 告警集成 | 资源异常告警通知             |
| 日志查看 | 集成日志查看功能             |

#### 6.1.4 资源模板

| 建议     | 说明                       |
| -------- | -------------------------- |
| 模板管理 | 支持保存常用资源配置为模板 |
| 快速创建 | 基于模板快速创建资源       |
| 模板分享 | 支持模板导入导出           |

### 6.2 用户体验改进建议

#### 6.2.1 表单优化

| 建议     | 说明                      |
| -------- | ------------------------- |
| 智能提示 | 输入时提供智能补全建议    |
| 历史记录 | 记住用户常用输入值        |
| 表单暂存 | 支持表单草稿保存          |
| 批量导入 | 支持从 CSV/Excel 导入数据 |

#### 6.2.2 列表优化

| 建议     | 说明                     |
| -------- | ------------------------ |
| 列配置   | 支持自定义显示列、列顺序 |
| 视图保存 | 保存列表视图配置         |
| 快速筛选 | 常用筛选条件快捷按钮     |
| 搜索增强 | 支持全文搜索、高级搜索   |

#### 6.2.3 详情页优化

| 建议      | 说明                      |
| --------- | ------------------------- |
| 实时刷新  | 详情页数据实时更新        |
| 操作历史  | 展示资源操作历史记录      |
| 关联跳转  | 快速跳转到关联资源        |
| YAML 编辑 | 支持高级用户直接编辑 YAML |

### 6.3 性能优化建议

| 建议     | 说明                     |
| -------- | ------------------------ |
| 数据缓存 | 合理使用前端缓存减少请求 |
| 懒加载   | 大数据量组件懒加载       |
| 虚拟滚动 | 长列表使用虚拟滚动       |
| 防抖节流 | 搜索、筛选等操作防抖处理 |
| 按需加载 | 路由级别代码分割         |

### 6.4 架构优化建议

| 建议       | 说明                           |
| ---------- | ------------------------------ |
| 状态管理   | 复杂状态考虑使用 Zustand/Redux |
| API 层封装 | 统一封装 API 调用层            |
| 错误边界   | 添加错误边界组件               |
| 日志系统   | 前端日志收集与分析             |

---

## 七、开发约束

### 7.1 技术约束

| 约束     | 说明                    |
| -------- | ----------------------- |
| UI 框架  | 必须使用 Ant Design 5.x |
| 开发语言 | 必须使用 TypeScript     |
| 包管理   | 使用 npm 或 pnpm        |
| 构建工具 | Vite 或 Webpack         |
| 代码规范 | ESLint + Prettier       |

### 7.2 设计约束

| 约束       | 说明                      |
| ---------- | ------------------------- |
| 响应式设计 | 必须支持响应式布局        |
| 主题定制   | 支持主题切换（亮色/暗色） |
| 品牌一致性 | 遵循设计规范              |

### 7.3 兼容性约束

| 约束     | 说明                     |
| -------- | ------------------------ |
| 向后兼容 | 新版本需兼容旧版本数据   |
| API 兼容 | 遵循 Kubernetes API 规范 |

---

## 八、验收标准

### 8.1 功能验收标准

| 模块     | 验收标准                             |
| -------- | ------------------------------------ |
| 导航系统 | 所有菜单项可正常跳转，面包屑正确显示 |
| VPC 管理 | CRUD 操作正常，依赖验证正确          |
| 子网管理 | CRUD 操作正常，状态计算正确          |
| EIP 管理 | 绑定/解绑功能正常                    |
| 负载均衡 | 端口规则管理正常                     |
| NAT 管理 | SNAT/DNAT 规则管理正常               |
| 云服务器 | 创建、标签管理功能正常               |
| 安全组   | 规则管理功能正常                     |
| 表单系统 | 所有字段类型、验证规则正常           |
| 列表组件 | 分页、排序、筛选、批量操作正常       |

### 8.2 性能验收标准

| 指标     | 验收标准             |
| -------- | -------------------- |
| 首屏加载 | ≤ 3 秒               |
| 列表加载 | ≤ 2 秒（100 条数据） |
| 表单提交 | ≤ 1 秒响应           |
| 内存占用 | ≤ 200MB              |

### 8.3 质量验收标准

| 指标           | 验收标准          |
| -------------- | ----------------- |
| 单元测试覆盖率 | ≥ 80%             |
| E2E 测试       | 核心流程测试通过  |
| 无严重 Bug     | 无 P0/P1 级别 Bug |
| 代码审查       | 通过代码审查      |

### 8.4 文档验收标准

| 文档     | 验收标准                 |
| -------- | ------------------------ |
| 需求文档 | 完整、准确               |
| 设计文档 | 包含架构设计、数据库设计 |
| API 文档 | 所有接口文档完整         |
| 用户手册 | 操作指引清晰             |
| 部署文档 | 部署步骤完整             |

---

## 九、附录

### 9.1 CRD 资源清单

| CRD 名称                             | API 组                    | 版本 | 说明        |
| ------------------------------------ | ------------------------- | ---- | ----------- |
| vpcs.kubeovn.io                      | kubeovn.io                | v1   | VPC 网络    |
| subnets.kubeovn.io                   | kubeovn.io                | v1   | 子网        |
| vips.kubeovn.io                      | kubeovn.io                | v1   | 虚拟 IP     |
| ovn-eips.kubeovn.io                  | kubeovn.io                | v1   | EIP         |
| ovn-fips.kubeovn.io                  | kubeovn.io                | v1   | 浮动 IP     |
| ovn-snat-rules.kubeovn.io            | kubeovn.io                | v1   | SNAT 规则   |
| ovn-dnat-rules.kubeovn.io            | kubeovn.io                | v1   | DNAT 规则   |
| switch-lb-rules.kubeovn.io           | kubeovn.io                | v1   | 负载均衡    |
| security-groups.kubeovn.io           | kubeovn.io                | v1   | 安全组      |
| ips.kubeovn.io                       | kubeovn.io                | v1   | IP 地址管理 |
| gateways.gateway.networking.k8s.io   | gateway.networking.k8s.io | v1   | Envoy 网关  |
| httproutes.gateway.networking.k8s.io | gateway.networking.k8s.io | v1   | HTTP 路由   |

### 9.2 标签清单

| 标签             | 值             | 用途             |
| ---------------- | -------------- | ---------------- |
| cloud.res.type   | vpc            | VPC 资源标识     |
| cloud.res.type   | vpc-subnet     | 子网资源标识     |
| cloud.res.type   | vip            | VIP 资源标识     |
| cloud.res.type   | load-balancer  | 负载均衡标识     |
| cloud.res.type   | eip            | EIP 资源标识     |
| cloud.res.type   | eip-group      | EIP 组标识       |
| cloud.res.type   | security-group | 安全组标识       |
| cloud.res.type   | cloud-instance | 云服务器标识     |
| cloud.res.type   | ssh-key        | SSH 密钥标识     |
| cloud.res.type   | backend-group  | 后端服务器组标识 |
| cloud.res.type   | envoy-gateway  | Envoy 网关标识   |
| cloud.res.vpc    | {vpcName}      | VPC 关联标识     |
| cloud.res.subnet | {subnetName}   | 子网关联标识     |

### 9.3 资源关系图

#### 9.3.1 核心资源关系架构

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              云平台资源关系总览                                   │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  ┌─────────────┐                                                                │
│  │    VPC      │ ←──────────────────────────────────────────────────────────┐   │
│  │  (网络空间)  │                                                          │   │
│  └──────┬──────┘                                                          │   │
│         │                                                                 │   │
│         ├──────────────────┬──────────────────┬──────────────────┐        │   │
│         ↓                  ↓                  ↓                  ↓        │   │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐ │   │
│  │   Subnet    │    │    EIP      │    │  Route Table│    │  Security   │ │   │
│  │   (子网)    │    │  (公网IP)   │    │  (路由表)   │    │  Group      │ │   │
│  └──────┬──────┘    └──────┬──────┘    └─────────────┘    └──────┬──────┘ │   │
│         │                  │                                      │        │   │
│         │                  │                                      │        │   │
│         ↓                  ↓                                      ↓        │   │
│  ┌─────────────┐    ┌─────────────┐                         ┌─────────────┐ │   │
│  │ Cloud Server│←───│ Bind EIP    │                         │  SG Rules   │ │   │
│  │  (云服务器)  │    │  (绑定EIP)  │                         │  (安全规则)  │ │   │
│  └──────┬──────┘    └─────────────┘                         └─────────────┘ │   │
│         │                                                                     │   │
│         ├──────────────────────────────────────────────────────────────────┤   │
│         │                                                                  │   │
│         ↓                                                                  │   │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                    │   │
│  │   Labels    │←───│Backend Group│←───│ HTTPRoute   │                    │   │
│  │  (实例标签)  │    │ (后端服务器组)│    │ (HTTP路由)  │                    │   │
│  └─────────────┘    └─────────────┘    └──────┬──────┘                    │   │
│                                               │                            │   │
│                                               ↓                            │   │
│                                        ┌─────────────┐                      │   │
│                                        │   Gateway   │                      │   │
│                                        │ (Envoy网关) │                      │   │
│                                        └─────────────┘                      │   │
│                                                                               │   │
└─────────────────────────────────────────────────────────────────────────────────┘
```

#### 9.3.2 网络资源关联关系

```
┌─────────────────────────────────────────────────────────────────┐
│                        网络资源关联图                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  VPC (vpcs.kubeovn.io)                                          │
│  ├── spec.staticRoutes[] ──→ RouteRule (虚拟对象)               │
│  │                                                              │
│  ├── Subnet (subnets.kubeovn.io)                                │
│  │   ├── spec.vpc ──────────→ VPC                               │
│  │   ├── status.v4usingIPs ──→ 已用 IP 数                       │
│  │   └── VIP (vips.kubeovn.io)                                  │
│  │       └── spec.subnet ───→ Subnet                            │
│  │                                                              │
│  ├── EIP (ovn-eips.kubeovn.io)                                  │
│  │   ├── spec.vpc ──────────→ VPC                               │
│  │   ├── spec.externalSubnet → EIP Group                        │
│  │   └── spec.ipName ───────→ Cloud Server IP                   │
│  │                                                              │
│  ├── NAT Gateway                                                │
│  │   ├── SNAT Rule (ovn-snat-rules.kubeovn.io)                  │
│  │   │   └── spec.vpcSubnet ─→ Subnet                           │
│  │   └── DNAT Rule (ovn-dnat-rules.kubeovn.io)                  │
│  │       ├── spec.v4Ip ─────→ 内网 IP                           │
│  │       └── spec.eip ───────→ EIP                              │
│  │                                                              │
│  └── Load Balancer (switch-lb-rules.kubeovn.io)                 │
│      └── spec.vip ──────────→ VIP                               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### 9.3.3 计算资源关联关系

```
┌─────────────────────────────────────────────────────────────────┐
│                        计算资源关联图                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ConfigMap (镜像)                                               │
│  ├── namespace: cloud-instance-images                           │
│  └── data.image ──────────→ Pod.spec.containers[].image        │
│                                                                 │
│  ConfigMap (SSH 密钥)                                           │
│  ├── namespace: default                                         │
│  ├── labels: cloud.res.type=ssh-key                             │
│  └── data.ssh-pub ─────────→ Pod.spec.volumes[].configMap      │
│                                                                 │
│  ConfigMap (实例标签)                                           │
│  ├── namespace: cloud-instance-labels                           │
│  ├── name: cloud.label.{vpc}.{key}                              │
│  └── data.value ────────────→ Service.spec.selector            │
│                                                                 │
│  Pod (云服务器)                                                  │
│  ├── labels: cloud.res.type=cloud-instance                      │
│  ├── annotations:                                               │
│  │   ├── ovn.kubernetes.io/logical_switch ─→ Subnet            │
│  │   └── ovn.kubernetes.io/ip_address ──────→ IP 地址           │
│  └── spec.volumes[].configMap ──────────────→ SSH Key          │
│                                                                 │
│  Service (后端服务器组)                                          │
│  ├── labels: cloud.res.type=backend-group                       │
│  ├── spec.clusterIP: None (Headless)                            │
│  ├── spec.selector ──────────────→ 匹配 Pod 标签               │
│  └── spec.ports[] ────────────────→ 服务端口                    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### 9.3.4 Envoy 网关资源关联关系

```
┌─────────────────────────────────────────────────────────────────┐
│                     Envoy 网关资源关联图                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  GatewayClass                                                   │
│  └── name: {vpc}-{subnet} ────→ 由 VPC+子网组合生成             │
│                                                                 │
│  Gateway (gateways.gateway.networking.k8s.io)                   │
│  ├── labels: cloud.res.type=envoy-gateway                       │
│  ├── spec.gatewayClassName ───→ GatewayClass                    │
│  └── spec.listeners[] ─────────→ Listener (虚拟对象)            │
│      ├── name: 监听器名称                                       │
│      ├── protocol: HTTP/HTTPS/TCP                               │
│      ├── port: 监听端口                                         │
│      └── hostname: 域名                                         │
│                                                                 │
│  HTTPRoute (httproutes.gateway.networking.k8s.io)               │
│  ├── labels:                                                    │
│  │   ├── cloud.res.route.gw.{gatewayName} ─→ Gateway           │
│  │   └── cloud.res.route.gc ─────────────────→ GatewayClass    │
│  ├── spec.parentRefs[] ────────→ Gateway + Listener             │
│  │   ├── name: Gateway 名称                                     │
│  │   └── sectionName: Listener 名称                             │
│  └── spec.rules[] ─────────────→ Rule (虚拟对象)                │
│      ├── matches[] ────────────→ MatchPath (虚拟对象)           │
│      │   └── path: { type, value }                              │
│      └── backendRefs[] ────────→ BackendRef (虚拟对象)          │
│          ├── name ─────────────→ Backend Group (Service)        │
│          ├── port ─────────────→ 服务端口                       │
│          └── weight ───────────→ 流量权重                       │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 9.4 虚拟对象机制说明

#### 9.4.1 虚拟对象概念

虚拟对象是指在前端创建的、不存在于 Kubernetes API Server 的 KubeObject。它们用于简化复杂数据结构的管理，提供统一的 CRUD 操作界面。

#### 9.4.2 虚拟对象清单

| 虚拟对象   | 数据来源                 | 存储位置      | 生效方式          |
| ---------- | ------------------------ | ------------- | ----------------- |
| RouteRule  | VPC.spec.staticRoutes[]  | VPC CRD       | vpc.patch()       |
| Listener   | Gateway.spec.listeners[] | Gateway CRD   | gateway.patch()   |
| Rule       | HTTPRoute.spec.rules[]   | HTTPRoute CRD | httpRoute.patch() |
| MatchPath  | Rule.matches[].path      | HTTPRoute CRD | httpRoute.patch() |
| BackendRef | Rule.backendRefs[]       | HTTPRoute CRD | httpRoute.patch() |
| Port       | Service.spec.ports[]     | Service CRD   | service.patch()   |

#### 9.4.3 虚拟对象状态管理

```typescript
// 状态定义
type VirtualObjectStatus = 'new' | 'available' | 'modified' | 'deleted';

// 状态转换规则
const statusTransitions = {
  new: {
    save: 'available', // 保存后变为可用
    delete: 'deleted', // 删除后标记为已删除
  },
  available: {
    modify: 'modified', // 修改后变为已修改
    delete: 'deleted', // 删除后标记为已删除
  },
  modified: {
    save: 'available', // 保存后变为可用
    delete: 'deleted', // 删除后标记为已删除
  },
  deleted: {
    save: 'removed', // 保存后从列表移除
  },
};
```

### 9.5 数据流向说明

#### 9.5.1 创建资源数据流

```
用户输入 → 表单验证 → JSON 数据生成 → API 调用 → Kubernetes 创建资源
    │           │            │             │              │
    └───────────┴────────────┴─────────────┴──────────────┘
                         前端处理                    后端处理
```

#### 9.5.2 虚拟对象操作数据流

```
┌─────────────────────────────────────────────────────────────────┐
│                    虚拟对象操作数据流                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. 读取阶段                                                    │
│     K8s Resource ──→ 提取数组字段 ──→ 创建虚拟对象列表          │
│                                                                 │
│  2. 操作阶段                                                    │
│     用户操作 ──→ 更新虚拟对象状态 ──→ React 状态更新            │
│                                                                 │
│  3. 保存阶段                                                    │
│     过滤非删除状态 ──→ 转换为数组格式 ──→ 调用 patch API        │
│                                                                 │
│  4. 刷新阶段                                                    │
│     API 返回 ──→ 重新读取资源 ──→ 更新虚拟对象列表              │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 9.6 数据结构定义

本节详细定义系统中所有 CRD 资源和虚拟对象的完整 JSON 数据结构，包括字段名称、数据类型、对象关联关系。

#### 9.6.1 Kube-OVN CRD 数据结构 (kubeovn.io/v1)

##### VPC (vpcs.kubeovn.io)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "Vpc",
  "metadata": {
    "name": "string", // 资源 ID，格式: vpc-{uuid}
    "namespace": "string", // 固定值: default
    "labels": {
      "cloud.res.type": "string" // 固定值: vpc
    },
    "annotations": {
      "cloudResName": "string", // 资源名称
      "cloudResDesc": "string", // 资源描述
      "cloudVpcNetworkCidrs": "string" // VPC 网段 CIDR
    },
    "creationTimestamp": "string" // 创建时间 (ISO 8601)
  },
  "spec": {
    "staticRoutes": [
      // 静态路由规则数组
      {
        "cidr": "string", // 目标网段 CIDR
        "nextHopIP": "string", // 下一跳 IP 地址
        "policy": "string" // 策略: policyDst 或 policySrc
      }
    ],
    "enableExternal": "boolean", // 是否启用外网访问
    "extraExternalSubnets": ["string"], // 外网子网名称数组
    "defaultSubnet": "string" // 默认子网名称
  },
  "status": {
    "subnets": [["string"]], // 关联的子网名称列表
    "vpcPeerings": ["string"], // VPC 对等连接列表
    "conditions": [
      // 状态条件
      {
        "type": "string",
        "status": "string",
        "message": "string"
      }
    ]
  }
}
```

**关联关系**:

- `metadata.name` → Subnet.spec.vpc (一对多)
- `spec.extraExternalSubnets[0]` → Subnet.metadata.name (外网子网)
- `spec.staticRoutes` → RouteRule (虚拟对象，一对多)

---

##### Subnet (subnets.kubeovn.io)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "Subnet",
  "metadata": {
    "name": "string", // 资源 ID，格式: subnet-{uuid}
    "namespace": "string", // 固定值: default
    "labels": {
      "cloud.res.type": "string", // 固定值: vpc-subnet
      "cloud.res.vpc": "string" // 所属 VPC 名称
    },
    "annotations": {
      "cloudResName": "string", // 资源名称
      "cloudResDesc": "string", // 资源描述
      "envoyGWStatus": "string" // Envoy 网关状态: available/disabled/unhealthy
    },
    "creationTimestamp": "string"
  },
  "spec": {
    "vpc": "string", // 所属 VPC 名称
    "cidrBlock": "string", // 子网 CIDR
    "gateway": "string", // 网关 IP
    "provider": "string", // 提供者: {vpc}-{subnet}.default.ovn
    "excludeIps": ["string"], // 排除的 IP 列表
    "allowSubnets": ["string"], // 允许的子网列表
    "enableLb": "boolean", // 是否启用负载均衡
    "enableEcmp": "boolean" // 是否启用 ECMP
  },
  "status": {
    "v4usingIPs": "number", // 已使用的 IPv4 数量
    "v4availableIPs": "number", // 可用的 IPv4 数量
    "v6usingIPs": "number", // 已使用的 IPv6 数量
    "v6availableIPs": "number", // 可用的 IPv6 数量
    "conditions": ["object"]
  }
}
```

**关联关系**:

- `spec.vpc` → VPC.metadata.name (多对一)
- `metadata.name` → VIP.spec.subnet (一对多)
- `metadata.name` → Pod.metadata.annotations["ovn.kubernetes.io/logical_switch"] (一对多)

---

##### VIP (vips.kubeovn.io)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "Vip",
  "metadata": {
    "name": "string", // 资源 ID
    "namespace": "string", // 固定值: default
    "labels": {
      "cloud.res.type": "string", // 固定值: vip
      "cloud.res.subnet": "string" // 所属子网
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string"
    }
  },
  "spec": {
    "subnet": "string", // 所属子网名称
    "type": "string", // 类型
    "v4ip": "string", // IPv4 地址
    "macAddress": "string" // MAC 地址
  },
  "status": {
    "ready": "boolean"
  }
}
```

**关联关系**:

- `spec.subnet` → Subnet.metadata.name (多对一)

---

##### OvnEip (ovn-eips.kubeovn.io)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "OvnEip",
  "metadata": {
    "name": "string", // 资源 ID，格式: eip-{uuid}
    "labels": {
      "cloud.res.type": "string", // 固定值: eip
      "cloud.res.eip.group": "string" // EIP 组名称
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string"
    }
  },
  "spec": {
    "externalSubnet": "string", // 外网子网名称
    "type": "string", // 类型: lrp, lsp, nat
    "v4Ip": "string", // IPv4 地址
    "macAddress": "string" // MAC 地址
  },
  "status": {
    "nat": "string", // 关联的 NAT 规则
    "ready": "boolean" // 就绪状态
  }
}
```

---

##### OvnFip (ovn-fips.kubeovn.io)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "OvnFip",
  "metadata": {
    "name": "string", // 与 OvnEip 同名
    "labels": {
      "cloud.res.type": "string"
    }
  },
  "spec": {
    "ovnEip": "string", // 关联的 OvnEip 名称
    "ipName": "string", // 内网 IP 资源名称
    "vpc": "string", // 所属 VPC
    "v4Ip": "string", // 内网 IPv4 地址
    "ipType": "string" // IP 类型: vip, ip
  }
}
```

**关联关系**:

- `metadata.name` = OvnEip.metadata.name (一对一)
- `spec.ovnEip` → OvnEip.metadata.name
- `spec.vpc` → VPC.metadata.name

---

##### OvnSnatRule (ovn-snat-rules.kubeovn.io)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "OvnSnatRule",
  "metadata": {
    "name": "string", // 资源 ID，格式: snat-{uuid}
    "labels": {
      "cloud.res.type": "string"
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string"
    }
  },
  "spec": {
    "ovnEip": "string", // 关联的 EIP 名称
    "vpcSubnet": "string", // 子网名称
    "ipName": "string", // IP 资源名称
    "vpc": "string", // 所属 VPC
    "v4IpCidr": "string" // CIDR 网段
  }
}
```

**关联关系**:

- `spec.ovnEip` → OvnEip.metadata.name
- `spec.vpc` → VPC.metadata.name
- `spec.vpcSubnet` → Subnet.metadata.name

---

##### OvnDnatRule (ovn-dnat-rules.kubeovn.io)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "OvnDnatRule",
  "metadata": {
    "name": "string", // 资源 ID，格式: dnat-{uuid}
    "labels": {
      "cloud.res.type": "string"
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string"
    }
  },
  "spec": {
    "ovnEip": "string", // 关联的 EIP 名称
    "ipName": "string", // 内网 IP 资源名称
    "vpc": "string", // 所属 VPC
    "v4Ip": "string", // 内网 IPv4 地址
    "externalPort": "number", // 外部端口
    "internalPort": "number", // 内部端口
    "protocol": "string" // 协议: TCP, UDP
  }
}
```

**关联关系**:

- `spec.ovnEip` → OvnEip.metadata.name
- `spec.vpc` → VPC.metadata.name

---

##### SwitchLBRule (switch-lb-rules.kubeovn.io)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "SwitchLBRule",
  "metadata": {
    "name": "string", // 资源 ID，格式: lb-{uuid}
    "namespace": "string", // 固定值: default
    "labels": {
      "cloud.res.type": "string" // 固定值: load-balancer
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string"
    }
  },
  "spec": {
    "vip": "string", // 虚拟 IP 地址
    "sessionAffinity": "string", // 会话亲和性
    "namespace": "string", // 固定值: default
    "selector": ["string"], // 选择器数组，格式: key=value
    "ports": [
      // 端口配置数组
      {
        "name": "string", // 端口名称
        "port": "number", // 服务端口
        "targetPort": "number", // 目标端口
        "protocol": "string" // 协议: TCP, UDP
      }
    ]
  }
}
```

**关联关系**:

- `spec.selector` → Pod.metadata.labels (通过标签匹配)

---

##### SecurityGroup (security-groups.kubeovn.io)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "SecurityGroup",
  "metadata": {
    "name": "string", // 资源 ID，格式: sg-{uuid}
    "labels": {
      "cloud.res.type": "string" // 固定值: security-group
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string"
    }
  },
  "spec": {
    "ingressRules": [
      // 入站规则
      {
        "ipVersion": "string", // IP 版本: IPv4, IPv6
        "protocol": "string", // 协议: TCP, UDP, ICMP, All
        "priority": "number", // 优先级
        "remoteIpPrefix": "string", // 远程 IP 前缀
        "portRangeMin": "number", // 端口范围最小值
        "portRangeMax": "number", // 端口范围最大值
        "policy": "string" // 策略: allow, deny
      }
    ],
    "egressRules": [
      // 出站规则
      {
        // 同 ingressRules 结构
      }
    ]
  }
}
```

---

#### 9.6.2 Gateway API CRD 数据结构 (gateway.networking.k8s.io/v1)

##### GatewayClass (gatewayclasses.gateway.networking.k8s.io)

```json
{
  "apiVersion": "gateway.networking.k8s.io/v1",
  "kind": "GatewayClass",
  "metadata": {
    "name": "string", // 格式: {vpc}-{subnet}
    "labels": {
      "cloud.res.vpc": "string", // 所属 VPC
      "cloud.res.subnet": "string" // 所属子网
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string"
    }
  },
  "spec": {
    "controllerName": "string", // 控制器名称
    "parametersRef": {
      // 参数引用
      "group": "string",
      "kind": "string",
      "name": "string"
    }
  }
}
```

**关联关系**:

- `metadata.name` → Gateway.spec.gatewayClassName (一对多)
- `metadata.labels["cloud.res.vpc"]` → VPC.metadata.name
- `metadata.labels["cloud.res.subnet"]` → Subnet.metadata.name

---

##### Gateway (gateways.gateway.networking.k8s.io)

```json
{
  "apiVersion": "gateway.networking.k8s.io/v1",
  "kind": "Gateway",
  "metadata": {
    "name": "string", // 资源 ID，格式: egw-{uuid}
    "namespace": "string", // 固定值: default
    "labels": {
      "cloud.res.type": "string" // 固定值: envoy-gateway
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string"
    }
  },
  "spec": {
    "gatewayClassName": "string", // GatewayClass 名称
    "listeners": [
      // 监听器数组
      {
        "name": "string", // 监听器名称，格式: egwl-{uuid}
        "protocol": "string", // 协议: HTTP, HTTPS, TCP
        "port": "number", // 端口号
        "hostname": "string", // 主机名 (可选)
        "tls": {
          // TLS 配置 (HTTPS 时)
          "mode": "string",
          "certificateRefs": ["object"]
        },
        "allowedRoutes": {
          // 允许的路由类型
          "namespaces": {
            "from": "string"
          },
          "kinds": ["object"]
        }
      }
    ],
    "addresses": [
      // 地址配置
      {
        "type": "string",
        "value": "string"
      }
    ]
  },
  "status": {
    "conditions": ["object"],
    "listeners": [
      // 监听器状态
      {
        "name": "string",
        "attachedRoutes": "number",
        "conditions": ["object"]
      }
    ]
  }
}
```

**关联关系**:

- `spec.gatewayClassName` → GatewayClass.metadata.name (多对一)
- `spec.listeners[].name` → HTTPRoute.spec.parentRefs[].sectionName (一对多)

---

##### HTTPRoute (httproutes.gateway.networking.k8s.io)

```json
{
  "apiVersion": "gateway.networking.k8s.io/v1",
  "kind": "HTTPRoute",
  "metadata": {
    "name": "string", // 资源 ID，格式: httpr-{uuid}
    "namespace": "string", // 固定值: default
    "labels": {
      "cloud.res.route.gw.{gatewayName}": "string", // 关联的 Gateway
      "cloud.res.route.gc": "string" // GatewayClass 名称
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string"
    }
  },
  "spec": {
    "parentRefs": [
      // 父引用
      {
        "name": "string", // Gateway 名称
        "namespace": "string", // Gateway 命名空间
        "sectionName": "string", // Listener 名称
        "port": "number" // 端口 (可选)
      }
    ],
    "hostnames": ["string"], // 匹配的主机名
    "rules": [
      // 路由规则数组
      {
        "matches": [
          // 匹配条件
          {
            "path": {
              "type": "string", // PathPrefix, Exact, RegularExpression
              "value": "string" // 路径值
            },
            "headers": [
              // 头部匹配 (可选)
              {
                "name": "string",
                "value": "string"
              }
            ],
            "queryParams": [
              // 查询参数匹配 (可选)
              {
                "name": "string",
                "value": "string"
              }
            ],
            "method": "string" // HTTP 方法 (可选)
          }
        ],
        "filters": [
          // 过滤器 (可选)
          {
            "type": "string", // RequestHeaderModifier, ResponseHeaderModifier, etc.
            "requestHeaderModifier": {
              "set": ["object"],
              "add": ["object"],
              "remove": ["string"]
            }
          }
        ],
        "backendRefs": [
          // 后端引用
          {
            "group": "string", // API 组，空为核心 API
            "kind": "string", // 资源类型，默认 Service
            "name": "string", // Service 名称
            "namespace": "string", // 命名空间
            "port": "number", // 端口
            "weight": "number" // 权重 (负载均衡)
          }
        ],
        "timeouts": {
          // 超时配置 (可选)
          "request": "string",
          "backendRequest": "string"
        }
      }
    ]
  },
  "status": {
    "parents": [
      // 父状态
      {
        "parentRef": "object",
        "conditions": ["object"]
      }
    ]
  }
}
```

**关联关系**:

- `spec.parentRefs[].name` → Gateway.metadata.name (多对一)
- `spec.parentRefs[].sectionName` → Gateway.spec.listeners[].name
- `spec.rules[].backendRefs[].name` → Service.metadata.name (后端服务器组)

---

#### 9.6.3 Kubernetes 原生资源数据结构

##### Service (Headless Service - 后端服务器组)

```json
{
  "apiVersion": "v1",
  "kind": "Service",
  "metadata": {
    "name": "string", // 资源 ID，格式: bg-{uuid}
    "namespace": "string", // 固定值: default
    "labels": {
      "cloud.res.type": "string", // 固定值: backend-group
      "cloud.res.vpc": "string" // 所属 VPC
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string"
    }
  },
  "spec": {
    "clusterIP": "string", // 固定值: None (Headless)
    "selector": {
      // 标签选择器
      "{key}": "string" // 匹配 Pod 标签
    },
    "ports": [
      // 端口配置
      {
        "name": "string",
        "protocol": "string", // TCP, UDP
        "port": "number", // 服务端口
        "targetPort": "number" // 目标端口
      }
    ],
    "type": "string" // ClusterIP
  }
}
```

**关联关系**:

- `spec.selector` → Pod.metadata.labels (通过标签匹配后端实例)
- `metadata.labels["cloud.res.vpc"]` → VPC.metadata.name

---

##### Pod (云服务器实例)

```json
{
  "apiVersion": "v1",
  "kind": "Pod",
  "metadata": {
    "name": "string", // 资源 ID，格式: instance-{uuid}
    "namespace": "string", // 固定值: default
    "labels": {
      "cloud.res.type": "string", // 固定值: cloud-instance
      "{labelKey}": "string" // 实例标签 (动态)
    },
    "annotations": {
      "cloudResName": "string",
      "cloudResDesc": "string",
      "ovn.kubernetes.io/logical_switch": "string", // 所属子网
      "ovn.kubernetes.io/ip_address": "string" // IP 地址
    }
  },
  "spec": {
    "containers": [
      {
        "name": "string",
        "image": "string", // 镜像地址
        "ports": ["object"],
        "resources": {
          "limits": {
            "cpu": "string",
            "memory": "string"
          },
          "requests": {
            "cpu": "string",
            "memory": "string"
          }
        },
        "volumeMounts": [
          // SSH 密钥挂载
          {
            "name": "ssh-key",
            "mountPath": "string",
            "readOnly": "boolean"
          }
        ]
      }
    ],
    "volumes": [
      // SSH 密钥卷
      {
        "name": "ssh-key",
        "configMap": {
          "name": "string" // SSH 密钥 ConfigMap 名称
        }
      }
    ]
  },
  "status": {
    "phase": "string", // Pending, Running, Succeeded, Failed
    "podIP": "string",
    "conditions": ["object"]
  }
}
```

**关联关系**:

- `metadata.annotations["ovn.kubernetes.io/logical_switch"]` → Subnet.metadata.name
- `spec.volumes[].configMap.name` → ConfigMap.metadata.name (SSH 密钥)
- `metadata.labels` → Service.spec.selector (被后端服务器组选择)

---

##### ConfigMap (镜像/SSH 密钥/实例标签)

**镜像 ConfigMap**:

```json
{
  "apiVersion": "v1",
  "kind": "ConfigMap",
  "metadata": {
    "name": "string", // 格式: cloud.image.{imageId}
    "namespace": "string", // 固定值: cloud-images
    "labels": {
      "cloud.res.type": "string" // 固定值: cloud-image
    }
  },
  "data": {
    "name": "string", // 镜像名称
    "description": "string", // 镜像描述
    "url": "string" // 镜像地址
  }
}
```

**SSH 密钥 ConfigMap**:

```json
{
  "apiVersion": "v1",
  "kind": "ConfigMap",
  "metadata": {
    "name": "string", // 格式: cloud.ssh.{sshKeyId}
    "namespace": "string", // 固定值: cloud-ssh-keys
    "labels": {
      "cloud.res.type": "string" // 固定值: ssh-key
    }
  },
  "data": {
    "name": "string", // 密钥名称
    "description": "string", // 密钥描述
    "publicKey": "string" // SSH 公钥内容
  }
}
```

**实例标签 ConfigMap**:

```json
{
  "apiVersion": "v1",
  "kind": "ConfigMap",
  "metadata": {
    "name": "string", // 格式: cloud.label.{vpcName}.{labelKey}
    "namespace": "string", // 固定值: cloud-instance-labels
    "labels": {
      "cloud.res.type": "string", // 固定值: instance-label
      "cloud.res.vpc": "string" // 所属 VPC
    }
  },
  "data": {
    "value": "string" // 标签值
  }
}
```

**关联关系**:

- 实例标签 ConfigMap.metadata.name 包含 `{vpcName}`，关联到 VPC
- 实例标签 ConfigMap.data.value 用于 Service.spec.selector

---

#### 9.6.4 虚拟对象数据结构

虚拟对象是前端为了简化复杂嵌套资源管理而创建的抽象对象，不直接存储在 Kubernetes 中。

##### RouteRule (路由规则虚拟对象)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "CloudRoute",
  "metadata": {
    "name": "string" // 格式: {vpcName}-{index}
  },
  "spec": {
    "cidr": "string", // 目标网段 CIDR
    "nextHopIP": "string", // 下一跳 IP
    "policy": "string", // 策略
    "status": "string", // 状态: available, new, deleted
    "forVpc": "string" // 所属 VPC 名称
  }
}
```

**数据来源**: VPC.spec.staticRoutes[]
**保存方式**: 通过 `vpc.patch({ spec: { staticRoutes: [...] } })` 生效

---

##### Listener (监听器虚拟对象)

```json
{
  "apiVersion": "gateway.networking.k8s.io/v1",
  "kind": "Listener",
  "metadata": {
    "name": "string" // 格式: {gatewayName}-listener-{index}
  },
  "spec": {
    "name": "string", // 监听器名称
    "protocol": "string", // HTTP, HTTPS, TCP
    "port": "number", // 端口
    "hostname": "string", // 主机名
    "status": "string", // 状态: available, new, deleted
    "routename": "string" // 关联的 HTTPRoute 名称
  }
}
```

**数据来源**: Gateway.spec.listeners[]
**保存方式**: 通过 `gateway.patch({ spec: { listeners: [...] } })` 生效

---

##### Rule (HTTPRoute 规则虚拟对象)

```json
{
  "apiVersion": "gateway.networking.k8s.io/v1",
  "kind": "Rule",
  "metadata": {
    "name": "string" // 格式: {httpRouteName}-rule-{index}
  },
  "spec": {
    "status": "string", // 状态: available, new, deleted
    "matches": ["object"], // PathMatch 数组
    "backendRefs": ["object"] // BackendRef 数组
  }
}
```

**数据来源**: HTTPRoute.spec.rules[]
**保存方式**: 通过 `httproute.patch({ spec: { rules: [...] } })` 生效

---

##### MatchPath (路径匹配虚拟对象)

```json
{
  "apiVersion": "gateway.networking.k8s.io/v1",
  "kind": "MatchPath",
  "metadata": {
    "name": "string" // 格式: {ruleName}-path-{index}
  },
  "spec": {
    "type": "string", // PathPrefix, Exact, RegularExpression
    "value": "string", // 路径值
    "status": "string" // 状态: available, new, deleted
  }
}
```

**数据来源**: HTTPRoute.spec.rules[].matches[].path
**保存方式**: 通过 HTTPRoute patch 生效

---

##### BackendRef (后端引用虚拟对象)

```json
{
  "apiVersion": "gateway.networking.k8s.io/v1",
  "kind": "BackendRef",
  "metadata": {
    "name": "string" // 格式: {ruleName}-backend-{index}
  },
  "spec": {
    "group": "string", // API 组
    "kind": "string", // 资源类型
    "name": "string", // Service 名称
    "port": "number", // 端口
    "weight": "number", // 权重
    "status": "string" // 状态: available, new, deleted
  }
}
```

**数据来源**: HTTPRoute.spec.rules[].backendRefs[]
**保存方式**: 通过 HTTPRoute patch 生效

---

##### VirtualPort (负载均衡端口虚拟对象)

```json
{
  "apiVersion": "kubeovn.io/v1",
  "kind": "VirtualPort",
  "metadata": {
    "name": "string" // 格式: {lbName}-port-{index}
  },
  "spec": {
    "name": "string", // 端口名称
    "port": "number", // 服务端口
    "targetPort": "number", // 目标端口
    "protocol": "string", // TCP, UDP
    "status": "string" // 状态: available, new, deleted
  }
}
```

**数据来源**: SwitchLBRule.spec.ports[]
**保存方式**: 通过 `switchlbrule.patch({ spec: { ports: [...] } })` 生效

---

#### 9.6.5 对象关联关系总览

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                            对象关联关系总览                                       │
├─────────────────────────────────────────────────────────────────────────────────┤
│                                                                                 │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │                        Kube-OVN 网络资源关联                               │   │
│  ├──────────────────────────────────────────────────────────────────────────┤   │
│  │                                                                          │   │
│  │  VPC ──┬──→ Subnet (spec.vpc)                                            │   │
│  │        ├──→ RouteRule (虚拟对象，从 spec.staticRoutes 提取)              │   │
│  │        ├──→ OvnSnatRule (spec.vpc)                                       │   │
│  │        ├──→ OvnDnatRule (spec.vpc)                                       │   │
│  │        └──→ GatewayClass (labels["cloud.res.vpc"])                       │   │
│  │                                                                          │   │
│  │  Subnet ──┬──→ VPC (spec.vpc)                                            │   │
│  │           ├──→ VIP (spec.subnet)                                         │   │
│  │           ├──→ Pod (annotations["ovn.kubernetes.io/logical_switch"])     │   │
│  │           └──→ GatewayClass (labels["cloud.res.subnet"])                 │   │
│  │                                                                          │   │
│  │  OvnEip ──┬──→ OvnFip (metadata.name 相同)                               │   │
│  │           ├──→ OvnSnatRule (spec.ovnEip)                                 │   │
│  │           └──→ OvnDnatRule (spec.ovnEip)                                 │   │
│  │                                                                          │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │                        Gateway API 资源关联                               │   │
│  ├──────────────────────────────────────────────────────────────────────────┤   │
│  │                                                                          │   │
│  │  GatewayClass ───→ Gateway (spec.gatewayClassName)                       │   │
│  │                                                                          │   │
│  │  Gateway ──┬──→ GatewayClass (spec.gatewayClassName)                     │   │
│  │            ├──→ Listener (虚拟对象，从 spec.listeners 提取)              │   │
│  │            └──→ HTTPRoute (spec.parentRefs[].name)                       │   │
│  │                                                                          │   │
│  │  HTTPRoute ──┬──→ Gateway (spec.parentRefs[].name)                       │   │
│  │              ├──→ Listener (spec.parentRefs[].sectionName)               │   │
│  │              ├──→ Rule (虚拟对象，从 spec.rules 提取)                    │   │
│  │              └──→ Service (spec.rules[].backendRefs[].name)              │   │
│  │                                                                          │   │
│  │  Rule ──┬──→ MatchPath (虚拟对象，从 matches 提取)                        │   │
│  │          └──→ BackendRef (虚拟对象，从 backendRefs 提取)                  │   │
│  │                                                                          │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
│  ┌──────────────────────────────────────────────────────────────────────────┐   │
│  │                        计算资源关联                                       │   │
│  ├──────────────────────────────────────────────────────────────────────────┤   │
│  │                                                                          │   │
│  │  Service ──┬──→ Pod (spec.selector 标签匹配)                             │   │
│  │            └──→ VPC (labels["cloud.res.vpc"])                            │   │
│  │                                                                          │   │
│  │  Pod ──┬──→ Subnet (annotations["ovn.kubernetes.io/logical_switch"])     │   │
│  │         ├──→ ConfigMap/SSH (spec.volumes[].configMap.name)               │   │
│  │         └──→ Service (metadata.labels 被 selector 匹配)                  │   │
│  │                                                                          │   │
│  │  ConfigMap ──┬──→ 镜像 (namespace: cloud-images)                         │   │
│  │               ├──→ SSH 密钥 (namespace: cloud-ssh-keys)                  │   │
│  │               └──→ 实例标签 (namespace: cloud-instance-labels)           │   │
│  │                                                                          │   │
│  │  SwitchLBRule ──┬──→ Pod (spec.selector 标签匹配)                        │   │
│  │                  └──→ VirtualPort (虚拟对象，从 spec.ports 提取)         │   │
│  │                                                                          │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                                                                                 │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

#### 9.6.6 数据类型说明

| 数据类型 | 说明       | 示例                   |
| -------- | ---------- | ---------------------- |
| string   | 字符串类型 | "vpc-abc123"           |
| number   | 数字类型   | 80, 443                |
| boolean  | 布尔类型   | true, false            |
| array    | 数组类型   | ["item1", "item2"]     |
| object   | 对象类型   | { "key": "value" }     |
| ISO 8601 | 时间格式   | "2024-01-01T00:00:00Z" |
| CIDR     | 网段格式   | "192.168.0.0/16"       |

---

### 9.7 术语表

| 术语 | 说明                                                   |
| ---- | ------------------------------------------------------ |
| VPC  | 虚拟私有云 (Virtual Private Cloud)                     |
| CIDR | 无类别域间路由 (Classless Inter-Domain Routing)        |
| EIP  | 弹性公网 IP (Elastic IP)                               |
| SNAT | 源地址转换 (Source Network Address Translation)        |
| DNAT | 目标地址转换 (Destination Network Address Translation) |
| CRD  | 自定义资源定义 (Custom Resource Definition)            |
| RBAC | 基于角色的访问控制 (Role-Based Access Control)         |

---

**文档结束**

> 本需求文档作为项目开发的唯一依据，开发过程中不再进行功能重构或需求变更。如有新增需求，需经过正式的需求变更流程审批后更新本文档。
