# 云资源管理插件 - 系统架构设计文档

> **版本**: v1.0  
> **日期**: 2026-03-13  
> **状态**: 设计阶段

---

## 一、系统概述

### 1.1 设计目标

本插件是一个基于 Headlamp 的 Kubernetes 云资源管理插件，旨在为运维人员提供友好的图形化界面，简化 Kube-OVN 云网络资源的创建、查看、编辑和删除操作。

### 1.2 核心特性

- **资源管理**: 提供完整的 CRUD 操作界面，管理云网络相关 CRD 资源
- **用户友好**: 通过表单化输入替代 YAML 编辑，降低操作门槛
- **插件集成**: 作为 Headlamp 插件运行，具备独立的导航系统和界面
- **UI 现代化**: 采用 Ant Design 作为 UI 框架，提供一致的用户体验
- **功能完整**: 覆盖网络、计算、存储、访问控制四大模块的所有资源管理需求

---

## 二、系统架构

### 2.1 整体架构图

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              Headlamp Web UI                                     │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │                      Cloud Portal Plugin (本插件)                        │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │   │
│  │  │   Navigation │  │   Common    │  │  Resource   │  │   Detail    │    │   │
│  │  │   System     │  │ Components  │  │   Views     │  │   Pages     │    │   │
│  │  │              │  │             │  │             │  │             │    │   │
│  │  │ • Sidebar    │  │ • Form      │  │ • ListView  │  │ • InfoCard  │    │   │
│  │  │ • Breadcrumb │  │ • Table     │  │ • CardView  │  │ • TabPanel  │    │   │
│  │  │ • Router     │  │ • Dialog    │  │ • Filter    │  │ • Relations │    │   │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘    │   │
│  │                                                                          │   │
│  │  ┌─────────────────────────────────────────────────────────────────┐    │   │
│  │  │                     Feature Modules                              │    │   │
│  │  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐           │    │   │
│  │  │  │Networking│ │ Compute  │ │ Storage  │ │ Access   │           │    │   │
│  │  │  │          │ │          │ │          │ │ Control  │           │    │   │
│  │  │  │• VPC     │ │• Server  │ │• Disk    │ │• Security│           │    │   │
│  │  │  │• Subnet  │ │• Image   │ │• Backup  │ │  Group   │           │    │   │
│  │  │  │• EIP     │ │• SSH Key │ │• Shared  │ │• ACL      │           │    │   │
│  │  │  │• LB      │ │• NIC     │ │  Storage │ │           │           │    │   │
│  │  │  │• NAT     │ │• Backend │ │• DNS     │ │           │           │    │   │
│  │  │  │• Route   │ │  Group    │ │          │ │           │           │    │   │
│  │  │  └──────────┘ └──────────┘ └──────────┘ └──────────┘           │    │   │
│  │  └─────────────────────────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────────────┘
                                        │
                                        ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         Headlamp API Proxy                                      │
│                    (Kubernetes API 代理层)                                       │
└─────────────────────────────────────────────────────────────────────────────────┘
                                        │
                                        ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         Kubernetes Cluster                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│  │ Kube-OVN    │  │ Gateway API │  │  Multus     │  │  Native     │            │
│  │ CRDs        │  │  CRDs       │  │   CNI       │  │ Resources   │            │
│  │             │  │             │  │             │  │             │            │
│  │• VPC        │  │• Gateway    │  │• NAD        │  │• Pod        │            │
│  │• Subnet     │  │• HTTPRoute  │  │             │  │• Service    │            │
│  │• EIP        │  │• GatewayClass│  │             │  │• ConfigMap  │            │
│  │• VIP        │  │             │  │             │  │             │            │
│  │• SNAT/DNAT  │  │             │  │             │  │             │            │
│  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘            │
└─────────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 模块划分

```
src/
├── components/
│   ├── common/              # 通用组件
│   │   ├── Form/           # 表单系统
│   │   ├── Table/          # 表格组件
│   │   ├── Dialog/         # 对话框组件
│   │   └── Card/           # 卡片组件
│   ├── networking/         # 网络模块
│   │   ├── vpc/           # VPC管理
│   │   ├── subnet/        # 子网管理
│   │   ├── eip/           # 公网IP管理
│   │   ├── lb/            # 负载均衡器
│   │   ├── nat/           # NAT网关
│   │   ├── route/         # 路由表
│   │   ├── vip/           # 虚拟IP
│   │   └── envoy/         # Envoy网关
│   ├── compute/            # 计算模块
│   │   ├── server/        # 云服务器
│   │   ├── image/         # 镜像管理
│   │   ├── sshkey/        # SSH密钥
│   │   ├── nic/           # 网卡管理
│   │   ├── backend/       # 后端服务器组
│   │   └── label/         # 云标签
│   ├── storage/            # 存储模块
│   │   ├── disk/          # 硬盘
│   │   ├── backup/        # 备份
│   │   └── shared/        # 共享存储
│   ├── accessControl/      # 访问控制模块
│   │   └── security/      # 安全组
│   └── boss/               # BOSS管理模块
│       ├── eipgroup/      # EIP组
│       └── eipaccess/     # EIP接入点
├── hooks/                  # 自定义Hooks
├── utils/                  # 工具函数
├── types/                  # TypeScript类型定义
├── constants/              # 常量定义
└── i18n/                   # 国际化配置
```

---

## 三、技术架构

### 3.1 技术栈

| 层级        | 技术选型                  | 版本      |
| ----------- | ------------------------- | --------- |
| 前端框架    | React                     | 18.x      |
| UI 组件库   | Ant Design                | 5.x       |
| 状态管理    | React Hooks / Context     | -         |
| 路由管理    | React Router              | 6.x       |
| 国际化      | i18next                   | latest    |
| HTTP 客户端 | Headlamp API Proxy        | built-in  |
| 构建工具    | Vite (via headlamp-plugin)| -         |
| 拖拽功能    | @dnd-kit                  | ^6.x      |
| 图标库      | @ant-design/icons         | ^5.x      |

### 3.2 数据流架构

```
┌─────────────────────────────────────────────────────────────────┐
│                        数据流架构                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────┐     ┌─────────────┐     ┌─────────────┐       │
│  │    View     │────▶│   Action    │────▶│   Service   │       │
│  │  (React)    │◀────│   (Hooks)   │◀────│   (API)     │       │
│  └─────────────┘     └─────────────┘     └─────────────┘       │
│         │                                       │               │
│         │                                       │               │
│         ▼                                       ▼               │
│  ┌─────────────┐                         ┌─────────────┐       │
│  │    State    │                         │ Kubernetes  │       │
│  │  (Context)  │                         │     API     │       │
│  └─────────────┘                         └─────────────┘       │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 3.3 组件通信机制

1. **父子组件通信**: Props + Callbacks
2. **跨层级通信**: React Context
3. **全局状态**: Custom Hooks + Context
4. **事件通信**: Event Emitter (必要时)

---

## 四、接口设计

### 4.1 内部接口规范

#### 4.1.1 资源列表组件接口

```typescript
interface ResourceListViewProps<T> {
  // 数据源
  resources: T[];
  loading: boolean;
  error?: Error;
  
  // 列定义
  columns: ColumnDef<T>[];
  
  // 操作
  onCreate?: () => void;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
  onRefresh?: () => void;
  
  // 分页
  pagination?: PaginationConfig;
  
  // 筛选和排序
  filters?: FilterConfig[];
  sortable?: boolean;
}
```

#### 4.1.2 表单组件接口

```typescript
interface FormConfig {
  fields: FormField[];
  validationRules?: ValidationRules;
  initialValues?: Record<string, unknown>;
  onSubmit: (values: Record<string, unknown>) => Promise<void>;
}

interface FormField {
  id: string;
  label: string;
  type: FieldType;
  required?: boolean;
  validation?: ValidationRule[];
  dependencies?: string[];
  dataSource?: DataSourceConfig;
}
```

### 4.2 外部 API 接口

#### 4.2.1 Kube-OVN CRD 资源

| 资源类型                    | API Group          | 版本   | 作用域   |
| --------------------------- | ------------------ | ------ | -------- |
| vpcs.kubeovn.io             | kubeovn.io         | v1     | Cluster  |
| subnets.kubeovn.io          | kubeovn.io         | v1     | Cluster  |
| vips.kubeovn.io             | kubeovn.io         | v1     | Cluster  |
| ovn-eips.kubeovn.io         | kubeovn.io         | v1     | Cluster  |
| ovn-fips.kubeovn.io         | kubeovn.io         | v1     | Cluster  |
| ovn-snat-rules.kubeovn.io   | kubeovn.io         | v1     | Cluster  |
| ovn-dnat-rules.kubeovn.io   | kubeovn.io         | v1     | Cluster  |
| switch-lb-rules.kubeovn.io  | kubeovn.io         | v1     | Cluster  |
| security-groups.kubeovn.io  | kubeovn.io         | v1     | Cluster  |
| ips.kubeovn.io              | kubeovn.io         | v1     | Cluster  |

#### 4.2.2 Gateway API 资源

| 资源类型                               | API Group                 | 版本   | 作用域     |
| -------------------------------------- | ------------------------- | ------ | ---------- |
| gateways.gateway.networking.k8s.io     | gateway.networking.k8s.io | v1     | Namespaced |
| httproutes.gateway.networking.k8s.io   | gateway.networking.k8s.io | v1     | Namespaced |
| gatewayclasses.gateway.networking.k8s.io| gateway.networking.k8s.io| v1     | Cluster    |

#### 4.2.3 Kubernetes 原生资源

| 资源类型       | API Group | 版本   | 作用域     | 用途           |
| -------------- | --------- | ------ | ---------- | -------------- |
| Pod            | core      | v1     | Namespaced | 云服务器       |
| Service        | core      | v1     | Namespaced | 后端服务器组   |
| ConfigMap      | core      | v1     | Namespaced | 镜像、SSH密钥  |

---

## 五、数据模型

### 5.1 核心资源模型

#### 5.1.1 VPC 模型

```typescript
interface VPC {
  apiVersion: 'kubeovn.io/v1';
  kind: 'Vpc';
  metadata: {
    name: string;
    annotations: {
      cloudResName: string;
      cloudResDesc?: string;
      cloudVpcNetworkCidrs?: string;
    };
    labels: {
      'cloud.res.type': 'vpc';
    };
    creationTimestamp: string;
  };
  spec: {
    namespaces?: string[];
    staticRoutes?: StaticRoute[];
    policyRoutes?: PolicyRoute[];
    enableExternal?: boolean;
    extraExternalSubnets?: string[];
  };
  status: {
    subnets?: string[];
    vpcPeerings?: string[];
    standby?: boolean;
    conditions?: Condition[];
  };
}
```

#### 5.1.2 子网模型

```typescript
interface Subnet {
  apiVersion: 'kubeovn.io/v1';
  kind: 'Subnet';
  metadata: {
    name: string;
    annotations: {
      cloudResName: string;
      cloudResDesc?: string;
      envoyGWStatus?: 'available' | 'disabled' | 'unhealthy';
    };
    labels: {
      'cloud.res.type': 'vpc-subnet';
      'vpc-subnet': string;
    };
  };
  spec: {
    vpc: string;
    cidrBlock: string;
    gateway: string;
    provider: string;
    excludeIps?: string[];
    natOutgoing?: boolean;
  };
  status: {
    v4availableIPs: number;
    v4usingIPs: number;
    conditions?: Condition[];
  };
}
```

### 5.2 虚拟对象模型

#### 5.2.1 路由规则虚拟对象

```typescript
interface RouteRule {
  apiVersion: 'kubeovn.io/v1';
  kind: 'RouteRule';
  metadata: {
    name: string; // 格式: {vpcName}-{index}
    namespace: 'default';
  };
  spec: {
    policy: 'policyDst' | 'policySrc';
    cidr: string;
    nextHopIP: string;
    forVpc: string;
    status: 'new' | 'available' | 'modified' | 'deleted';
  };
}
```

#### 5.2.2 安全组规则虚拟对象

```typescript
interface SGRule {
  apiVersion: 'kubeovn.io/v1';
  kind: 'SGRule';
  metadata: {
    name: string;
  };
  spec: {
    ipVersion: 'ipv4' | 'ipv6';
    protocol: 'all' | 'tcp' | 'udp' | 'icmp';
    priority: number;
    remoteType: 'address' | 'securityGroup';
    remoteAddress?: string;
    remoteSecurityGroup?: string;
    portRangeMin?: number;
    portRangeMax?: number;
    policy: 'allow' | 'deny';
    status: 'new' | 'available' | 'deleted';
  };
}
```

---

## 六、安全设计

### 6.1 认证与授权

- 复用 Headlamp 的认证机制
- 基于 Kubernetes RBAC 进行权限控制
- 通过 Headlamp API Proxy 访问 Kubernetes API

### 6.2 数据安全

- 所有 API 通信通过 HTTPS
- 敏感信息（如 SSH 密钥）安全存储在 ConfigMap 中
- 前端不存储敏感凭证

### 6.3 操作审计

- 记录所有资源变更操作
- 支持操作日志查询
- 关键操作需要确认

---

## 七、性能设计

### 7.1 优化策略

| 策略       | 说明                          |
| ---------- | ----------------------------- |
| 数据缓存   | 合理使用 React Query/SWR 缓存 |
| 虚拟滚动   | 大数据量列表使用虚拟滚动      |
| 懒加载     | 路由级别代码分割              |
| 防抖节流   | 搜索、筛选等操作防抖处理      |
| 按需加载   | 组件按需加载                  |

### 7.2 性能指标

| 指标             | 目标值   |
| ---------------- | -------- |
| 首页加载时间     | ≤ 3 秒   |
| 列表页加载时间   | ≤ 2 秒   |
| 表单提交响应时间 | ≤ 1 秒   |
| 内存占用         | ≤ 200MB  |

---

## 八、扩展性设计

### 8.1 模块扩展

- 采用模块化架构，各模块独立开发
- 新资源类型可通过配置快速添加
- 支持插件化扩展

### 8.2 主题扩展

- 支持 Ant Design 主题定制
- 支持亮色/暗色主题切换
- 支持品牌色定制

### 8.3 国际化扩展

- 基于 i18next 实现国际化
- 支持多语言切换
- 易于添加新语言

---

## 九、部署架构

### 9.1 部署方式

```
┌─────────────────────────────────────────────────────────────┐
│                     Headlamp Deployment                      │
│                                                              │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                 Headlamp Server                      │   │
│  │  ┌─────────────────────────────────────────────┐   │   │
│  │  │           Plugin Directory                   │   │   │
│  │  │  ┌─────────────────────────────────────┐   │   │   │
│  │  │  │   cloud-portal/                     │   │   │   │
│  │  │  │   ├── main.js                       │   │   │   │
│  │  │  │   ├── package.json                  │   │   │   │
│  │  │  │   └── ...                           │   │   │   │
│  │  │  └─────────────────────────────────────┘   │   │   │
│  │  └─────────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────────┘   │
│                         │                                    │
│                         ▼                                    │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Kubernetes API Server                   │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 9.2 安装步骤

1. 构建插件: `npm run build`
2. 打包插件: `npm run package`
3. 将 tarball 复制到 Headlamp 插件目录
4. 重启 Headlamp

---

## 十、附录

### 10.1 参考资料

- [Headlamp 插件开发文档](https://headlamp.dev/docs/latest/development/plugins/)
- [Kube-OVN 文档](https://kubeovn.github.io/docs/)
- [Gateway API 规范](https://gateway-api.sigs.k8s.io/)
- [Ant Design 设计规范](https://ant.design/docs/spec/introduce)

### 10.2 术语表

| 术语     | 说明                      |
| -------- | ------------------------- |
| VPC      | 虚拟私有云                |
| EIP      | 弹性公网 IP               |
| SNAT     | 源网络地址转换            |
| DNAT     | 目的网络地址转换          |
| VIP      | 虚拟 IP                   |
| LB       | 负载均衡器                |
| CRD      | 自定义资源定义            |
| NAD      | 网络附加定义 (Multus)     |
