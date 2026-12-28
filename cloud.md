# cloud（cloud-portal v1.0.0）项目说明

来源：`cloudtensor/cloud`，归档于本目录 `cloud/`。

## 基本定位

基于 Headlamp 的 Kube-OVN 云资源管理插件，按 `REQUIREMENTS.md`（2026-03-13，v1.0，"新插件项目开发的唯一依据"）从零设计的新版实现，目标是以 Ant Design 表单化界面替代 YAML 编辑，覆盖网络、计算、存储、访问控制、BOSS 管理等模块。

- 包名：`cloud-portal`，版本 `1.0.0`，Apache-2.0
- 依赖：`@kinvolk/headlamp-plugin` ^0.13.1、`antd` ^5.15.0、`react-router-dom` ^6.22.0、`i18next` / `react-i18next`、`@dnd-kit/*`、`vitest` ^1.2.2、`typescript` ^5.3.3
- 运行要求：Headlamp >= 0.13.0（调试记录使用 v0.39.0）、Kubernetes >= 1.29、Kube-OVN >= 1.15、Node.js >= 18

## 时间与版本线

- Git 仅 1 次初始提交 `e889efdb`（2026-03-14 00:53，"Initial commit: Cloud Portal Headlamp Plugin v1.0.0"）。
- 文件持续修改至 2026-03-14 13:58（`src/hooks/useK8sResource.ts`、`dist/main.js`）。
- 归档时排除了 `.git`、`node_modules`；原仓库 `.git` 约 156 MB，因初始提交误提交了 125,812 个 `node_modules` 文件。

## 代码与功能现状

- 25 个 TS/TSX 文件，约 5,346 行。
- 入口 `src/index.tsx` 直接调用 `registerSidebarEntry` / `registerRoute` 注册三级侧边栏与路由，菜单包括云平台、网络（VPC、私有网络、公网 IP、EIP 组）、计算（云服务器）、存储（硬盘）、访问控制（安全组）、BOSS 管理。
- 已实现列表页：VPC 列表与表单/详情、私有网络（Subnet）列表、EIP 列表、EIP 组列表、安全组列表、云服务器列表、硬盘列表；其余菜单与模块首页为占位组件。
- 公共层：`src/constants/index.ts`（标签/注释/路由常量）、`src/types/index.ts`、`src/utils/api.ts`（API 封装）、`src/hooks/useK8sResource.ts`、`useResource.ts`、`useForm.ts`、`src/components/common/Form`、`ResourceList`。
- 测试：`src/__tests__/` 下 3 个测试文件（helpers、useForm、setup）。

## 文档与调试资料

- `REQUIREMENTS.md`（约 227 KB）：完整需求文档，包括 CRD、字段、表单与交互约定。
- `docs/ARCHITECTURE.md`、`docs/DEPLOYMENT.md`、`docs/API.md`、`docs/DEVELOPMENT.md`：架构、部署、API 与开发说明（2026-03-13）。
- `README.md`：功能特性与安装步骤。
- `DEBUG_NOTES.md`：Headlamp v0.39.0 Docker 调试、插件打包部署与验证命令。
- `cloud-portal-1.0.0.tar.gz`、`dist/main.js`：打包与构建产物。

## 归档备注

它是较晚立项的新架构基线，但功能实现仍属骨架阶段；后续开发可将其作为目标结构，从 `kube-ovn-plugin` 迁移已验证的业务组件与表单能力。
