# kube-ovn-plugin 项目说明

来源：`cloudtensor/kube-ovn-plugin`，归档于本目录 `kube-ovn-plugin/`。

## 基本定位

较早的 Headlamp + Kube-OVN 云资源管理插件原型，基于 Headlamp 默认模板演进，以 MUI 与 Headlamp CommonComponents 构建侧边栏、通用表单与资源列表。

- 包名：`kube-ovn-plugin`，版本 `0.1.0`，描述仍为模板默认值 "Your Headlamp plugin"
- 依赖：`@kinvolk/headlamp-plugin` ^0.13.1、`@dnd-kit/*`；`package.json` 将 TypeScript 覆盖为 5.6.2，i18n 含 `es`、`zh`
- 入口 `src/index.tsx` 通过 `registerAppBarAction` 挂载 `CloudComponent`，在 i18n 就绪后调用 `cloudSidebar(t)` 注册侧边栏；`rmSidebar()` 可过滤 Headlamp 默认菜单（当前注释掉）

## 时间与版本线

- Git 共 12 次提交：2026-02-10 `3d52bf7` first commit 至 2026-03-09 `354a81d`（中间含 `refactor components`、`common form` 等提交）。
- 工作区存在大量未提交改动，持续到 2026-03-19 01:00（`src/components/common/CreateResourceDialog-design.md`、`CreateResourceDialog.tsx` 00:56、`backendGroup.tsx` 00:54、`dist/main.js` 00:55、`vpc.tsx` 00:18 等）。

## 代码与功能现状

- 166 个 TS/TSX 文件，约 41,969 行，功能覆盖面远大于 `cloud`。
- `src/cloud/`：按计算、网络、存储、访问控制、BOSS 管理分组的侧边栏与页面注册（含 `vpc.tsx`、`publicIP.tsx`、`loadBalancer.tsx`、`natGateway.tsx`、`routeTable.tsx`、`envoyGW.tsx` 等），另有 `src/cloud/cloud copy.tsx` 等副本。
- `src/components/`：通用能力主体，包括 `common/Form`（FieldFactory 及各类字段、MultiRowForm、JsonInputForm、validationRules 与 9 个测试文件）、`common/DataProvider`、`common/ResourceListView`、`common/TabDetails`、`common/MultiRowFormEditor`、`common/MultiRowFormEditorV2`、`common/SubVirtualObject` 等；以及 `networking`、`compute`、`accessControl`、`boss` 业务组件。
- `src/other/`、`src/resources/`：备份、草稿与零散组件（大量 `"xxx copy.tsx"`、`.bk` 文件）。
- `src/standards/`：图标使用、JSONPath 工具、通知分析等规范文档。
- 测试：`BUSINESS_ISSUES.md` 记录共 161 个测试，142 通过、19 失败，主要与 MUI Select/MultiSelect 在测试环境中的 Portal 渲染及 `SelectFetchField` 未包裹 `FetchDataProvider` 有关。

## 文档与工具资料

- `AGENTS.md`：AI 编码代理指南（脚本、代码风格、导入顺序、命名约定、测试规范）。
- `BUSINESS_ISSUES.md`：单元测试发现的业务代码问题与修复记录。
- `README.md`：仍是 Headlamp 插件模板默认内容（含 `# test`）。
- `doc/`、`locales/`、`dist/`：组件文档、多语言文件与构建产物；`.opencode/` 为本地工具配置。

## 归档备注

这是功能更完整但结构较乱、尚未收敛的旧原型；参考时需注意 `src/cloud` 与 `src/components` 的平行实现和大量 copy/草稿文件。建议从其中提取通用表单、资源列表和实际 CRD 操作逻辑，迁移到新版 `cloud` 基线。
