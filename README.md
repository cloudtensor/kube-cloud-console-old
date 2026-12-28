# kube-cloud-console-old

历史参考归档：整理并保存两个 Headlamp + Kube-OVN 云资源管理插件项目，供后续重构与功能迁移时查阅。

源路径（WSL 下 `/home/ken/code-projects/cloudtensor/` 与 `/mnt/c/home/projects/cloudtensor/` 为同一目录）：

- `cloud/` ← `cloudtensor/cloud`
- `kube-ovn-plugin/` ← `cloudtensor/kube-ovn-plugin`

归档说明：

- 两个子项目原有的 `.git` 目录已移除，`node_modules`、`.eslintcache`、`.opencode/opencode.db*` 未纳入归档；源码、文档、配置与 `dist` 构建产物保持原样。
- 原始目录未改动，本目录作为只读参考基线，以单个新 git 仓库提交。
- 各项目详细说明见 [`cloud.md`](./cloud.md) 与 [`kube-ovn-plugin.md`](./kube-ovn-plugin.md)。

## 两个项目对比

两者**不是同一个 git 仓库的两个版本**，而是同一产品（Headlamp 插件，用于管理 Kube-OVN 云网络资源）的两套独立实现。它们共用相同的 CRD/label 约定（`kubeovn.io/v1`、`cloud.res.type=...`）与模块划分（网络、计算、存储、访问控制、BOSS 管理），但技术栈与代码基线完全不同。

| 维度 | `cloud`（cloud-portal v1.0.0） | `kube-ovn-plugin`（v0.1.0） |
| --- | --- | --- |
| 定位 | 按 `REQUIREMENTS.md`（2026-03-13，注明"新插件项目开发的唯一依据"）全新重写的目标项目 | 早期原型，长期迭代的工作区 |
| UI / 技术栈 | Ant Design 5 + React 18 + i18next + vitest | MUI + `@kinvolk/headlamp-plugin` ^0.13.1 CommonComponents |
| 代码规模 | 25 个 TS/TSX，约 5,346 行 | 166 个 TS/TSX，约 41,969 行（含 `src/cloud`、`src/components`、`src/other` 多处平行目录与草稿副本） |
| Git 历史 | 1 次初始提交 `e889efdb`（2026-03-14 00:53） | 12 次提交，2026-02-10 ~ 2026-03-09（末次 `354a81d`） |
| 最新文件时间 | 2026-03-14 13:58（`dist/main.js`、hooks/components） | 2026-03-19 01:00（`CreateResourceDialog-design.md`、`dist/main.js` 00:55），大量未提交改动 |
| 功能覆盖 | VPC/子网/EIP/EIP 组/安全组/云服务器/硬盘等基础列表页，多数菜单为占位首页 | 通用表单、资源列表、DataProvider、TabDetails、MultiRowFormEditorV2 等，覆盖资源更广 |
| 测试与文档 | 3 个单元测试；`REQUIREMENTS.md`、`docs/ARCHITECTURE.md` 等完整设计文档、`DEBUG_NOTES.md` | 161 个测试（`BUSINESS_ISSUES.md` 记录 142 通过 / 19 失败）；`AGENTS.md`、`BUSINESS_ISSUES.md`、`doc/`、`src/standards/` |

### 哪个版本更新

- **按立项与正式提交**：`cloud` 更新。它是 3/13 立项、3/14 提交的 v1.0.0 重写版，比 `kube-ovn-plugin` 的最后一次提交（3/9）晚 5 天。
- **按实际最后编辑时间**：`kube-ovn-plugin` 更晚。它的未提交工作一直持续到 3/19 01:00，比 `cloud` 最新构建（3/14 13:58）晚 5 天，且业务功能与组件积累远多于 `cloud`。

结论：`cloud` 是新架构/新版本的起点，`kube-ovn-plugin` 是功能更全但尚未收敛的旧原型。后续开发建议以 `cloud` 为基线，从 `kube-ovn-plugin` 迁移业务组件与表单能力。

### 已知注意事项

- `cloud` 的初始提交误将 `node_modules` 一并提交（125,812 个文件，`.git` 约 156 MB），导致原仓库 `git status` 很慢；其 `.gitignore` 仅含 `node_modules`，未忽略 `dist`。
- `kube-ovn-plugin` 存在 `src/cloud` 与 `src/components` 平行目录，以及 `src/other`、`"xxx copy.tsx"` 等大量备份/草稿文件，参考时需甄别。
