# 云资源管理门户 (Cloud Portal)

[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Headlamp](https://img.shields.io/badge/Headlamp-%3E%3D0.13.0-green.svg)](https://headlamp.dev/)
[![Kube-OVN](https://img.shields.io/badge/Kube--OVN-%3E%3D1.15-orange.svg)](https://kubeovn.github.io/)

一个基于 Headlamp 的 Kubernetes 云资源管理插件，为 Kube-OVN 云网络资源提供可视化管理界面。

[English](./README_EN.md) | 简体中文

---

## 📋 功能特性

### 网络模块 (Networking)
- **VPC 网络** - 虚拟私有云的创建、管理和配置
- **私有网络** - 子网管理、LB 入口配置
- **公网 IP** - EIP 的创建、绑定和解绑
- **负载均衡器** - 基于 VIP 的负载均衡和端口转发
- **NAT 网关** - SNAT/DNAT 规则管理
- **路由表** - 静态路由规则配置
- **子网 VIP** - 虚拟 IP 管理
- **Envoy 网关** - 基于 Gateway API 的七层负载均衡

### 计算模块 (Compute)
- **云服务器** - 基于 Pod 的实例管理
- **镜像** - 镜像配置管理
- **SSH 密钥** - 公钥管理
- **网卡** - IP 地址分配查看
- **后端服务器组** - 基于 Service 的后端组管理
- **云标签** - 实例标签管理

### 存储模块 (Storage)
- **硬盘** - 块存储管理 (开发中)
- **备份** - 资源备份管理 (开发中)
- **共享存储** - 共享文件系统 (开发中)

### 访问控制模块 (Access Control)
- **安全组** - 入站/出站规则管理
- **网络访问控制** - ACL 规则管理 (开发中)

### BOSS 管理模块
- **EIP 组** - 弹性公网 IP 地址池管理
- **EIP 接入点** - 公网接入点配置查看

---

## 🚀 快速开始

### 环境要求

- Headlamp >= 0.13.0
- Kubernetes >= 1.29
- Kube-OVN >= 1.15
- Node.js >= 18.0 (开发环境)

### 安装

#### 方式一：Headlamp 桌面版

1. 下载最新插件包 [releases](https://github.com/cloud-portal/headlamp-plugin/releases)
2. 打开 Headlamp → 插件 → 安装插件
3. 选择下载的 `.tgz` 文件
4. 重启 Headlamp

#### 方式二：Headlamp 集群版

```bash
# 1. 下载插件包
wget https://github.com/cloud-portal/headlamp-plugin/releases/download/v1.0.0/cloud-portal-1.0.0.tgz

# 2. 解压
tar -xzf cloud-portal-1.0.0.tgz

# 3. 复制到 Headlamp 插件目录
kubectl cp ./package headlamp-pod:/headlamp/plugins/cloud-portal

# 4. 重启 Headlamp
kubectl rollout restart deployment headlamp
```

详细安装说明请参考 [部署文档](./docs/DEPLOYMENT.md)

---

## 🛠️ 开发

### 克隆代码

```bash
git clone https://github.com/cloud-portal/headlamp-plugin.git
cd headlamp-plugin
```

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm start
```

### 构建

```bash
npm run build
```

### 打包

```bash
npm run package
```

### 代码检查

```bash
npm run lint
npm run tsc
```

### 测试

```bash
npm test
npm run test:coverage
```

---

## 📚 文档

- [系统架构设计](./docs/ARCHITECTURE.md) - 系统架构、模块划分、技术选型
- [API 接口定义](./docs/API.md) - Kubernetes API 接口文档
- [开发规范](./docs/DEVELOPMENT.md) - 代码规范、命名约定、最佳实践
- [部署说明](./docs/DEPLOYMENT.md) - 安装、配置、故障排查

---

## 🏗️ 项目结构

```
cloud-portal/
├── src/
│   ├── components/          # 组件目录
│   │   ├── common/         # 通用组件 (Form, Table, Dialog)
│   │   ├── networking/     # 网络模块组件
│   │   ├── compute/        # 计算模块组件
│   │   ├── storage/        # 存储模块组件
│   │   ├── accessControl/  # 访问控制模块组件
│   │   └── boss/           # BOSS 管理模块组件
│   ├── hooks/              # 自定义 React Hooks
│   ├── utils/              # 工具函数
│   ├── types/              # TypeScript 类型定义
│   ├── constants/          # 常量定义
│   └── i18n/               # 国际化配置
├── docs/                   # 文档目录
├── package.json
├── tsconfig.json
└── README.md
```

---

## 🎨 UI 预览

### VPC 网络列表

```
┌─────────────────────────────────────────────────────────────┐
│ VPC 网络                                                    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ [+ 创建 VPC 网络] [刷新]                    合计: 3         │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 🟢 生产环境 VPC (vpc-abc123)        [编辑] [删除]       │ │
│ │                                                         │ │
│ │ VPC 网段: 192.168.0.0/16                                │ │
│ │ 子网数: 3    状态: 正常运行                             │ │
│ │ 创建时间: 2024-01-15 10:30:00                           │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 云服务器详情

```
┌─────────────────────────────────────────────────────────────┐
│ 🟢 Web Server (i-xyz789)          [编辑] [删除] [控制台]    │
├─────────────────────────────────────────────────────────────┤
│ [基本信息] [网络配置] [安全组] [监控] [日志]                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ 基本信息                                                    │
│ ─────────────────────────────────────────────────────────   │
│ 资源 ID:        i-xyz789                                    │
│ 资源名称:       Web Server                                  │
│ 状态:           🟢 运行中                                   │
│ 镜像:           nginx:latest                                │
│ 所属子网:       subnet-web                                  │
│ IP 地址:        192.168.1.100                               │
│ 创建时间:       2024-01-15 10:30:00                         │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔧 技术栈

- **前端框架**: React 18
- **UI 组件库**: Ant Design 5.x
- **状态管理**: React Hooks + Context
- **路由管理**: React Router 6.x
- **国际化**: i18next
- **构建工具**: Vite (via headlamp-plugin)
- **拖拽功能**: @dnd-kit
- **图标库**: @ant-design/icons

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

### 贡献流程

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'feat: add amazing feature'`)
4. 推送分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

请参考 [开发规范](./docs/DEVELOPMENT.md) 了解代码规范。

---

## 📄 许可证

本项目采用 [Apache 2.0 许可证](./LICENSE)。

---

## 🙏 致谢

- [Headlamp](https://headlamp.dev/) - Kubernetes Web UI
- [Kube-OVN](https://kubeovn.github.io/) - Kubernetes 网络插件
- [Gateway API](https://gateway-api.sigs.k8s.io/) - Kubernetes 网关 API
- [Ant Design](https://ant.design/) - UI 组件库

---

## 📞 联系我们

- **GitHub Issues**: [提交问题](https://github.com/cloud-portal/headlamp-plugin/issues)
- **文档**: [完整文档](https://cloud-portal.readthedocs.io)
- **邮箱**: support@cloud-portal.io

---

<p align="center">
  Made with ❤️ by Cloud Portal Team
</p>
