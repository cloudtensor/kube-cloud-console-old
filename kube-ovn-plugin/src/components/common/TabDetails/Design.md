# TabDetails 组件设计文档

## 概述

`TabDetails` 是一个通用的 Tab 详情展示组件，支持灵活的布局配置、资源自动加载和嵌套使用。主要用于 Kubernetes CRD 资源的详情页面展示，也可用于任何需要 Tab 切换的场景。

## 设计目标

1. **自包含**：支持自动加载 CRD 资源，无需依赖外部组件
2. **通用性**：支持任意类型的内容展示
3. **灵活性**：支持 Tab 位置切换（顶部/左侧）
4. **嵌套支持**：Tab 内容可以是另一个 TabDetails 组件
5. **可扩展性**：Header 支持自定义渲染组件
6. **简洁性**：API 简单易用，减少样板代码

## 组件架构

```
TabDetails
├── ResourceLoader (可选，自动加载资源)
│   ├── 加载 CRD 信息
│   └── 加载资源实例
│
├── Header (可选)
│   ├── title (支持函数形式)
│   ├── extraInfo (支持函数形式)
│   ├── actions (支持函数形式)
│   └── customRenderer (自定义渲染组件)
│
└── Tab 容器
    ├── Tab 标题区 (position: 'top' | 'left')
    │   ├── Tab 1 (label/badge 支持 resource 参数)
    │   ├── Tab 2
    │   └── Tab N
    │
    └── Tab 内容区
        └── TabContent (自动传入 resource 参数)
```

## API 定义

### TabDetailsProps

| 属性             | 类型                                | 必填 | 默认值           | 说明                      |
| ---------------- | ----------------------------------- | ---- | ---------------- | ------------------------- |
| `position`       | `'top' \| 'left'`                   | 否   | `'top'`          | Tab 标题位置              |
| `header`         | `HeaderConfig`                      | 否   | -                | Header 配置               |
| `tabs`           | `TabItem[]`                         | 是   | -                | Tab 项配置列表            |
| `defaultTab`     | `string`                            | 否   | 第一个启用的 Tab | 默认激活的 Tab ID         |
| `resourceLoader` | `ResourceLoaderConfig`              | 否\* | -                | 资源加载配置              |
| `resource`       | `KubeObjectInterface \| null`       | 否\* | -                | 外部传入的资源对象        |
| `sharedProps`    | `Omit<TabContentProps, 'resource'>` | 否   | -                | 传递给所有 Tab 的公共属性 |
| `onTabChange`    | `(newTabId, currentTabId) => boolean \| Promise<boolean>` | 否 | - | Tab 切换前的回调，返回 false 可阻止切换 |

\*注：`resourceLoader` 和 `resource` 二选一，至少提供一个

**`onTabChange` 回调说明**：

`onTabChange` 在用户点击切换 Tab 时触发，可用于：
- 在切换前检查未保存的修改
- 显示确认对话框
- 执行异步验证

```typescript
// 同步返回
onTabChange={(newTabId, currentTabId) => {
  if (hasUnsavedChanges) {
    return confirm('有未保存的修改，确定要离开吗？');
  }
  return true;
}}

// 异步返回
onTabChange={async (newTabId, currentTabId) => {
  const canChange = await checkSomeCondition();
  return canChange;
}}
```

### ResourceLoaderConfig

| 属性        | 类型     | 必填 | 说明                             |
| ----------- | -------- | ---- | -------------------------------- |
| `crd`       | `string` | 是   | CRD 名称，如 `'vpcs.kubeovn.io'` |
| `name`      | `string` | 是   | 资源名称                         |
| `namespace` | `string` | 否   | 命名空间，`'-'` 表示集群级别     |
| `cluster`   | `string` | 否   | 集群名称                         |

### TabItem

| 属性              | 类型                                     | 必填 | 说明                 |
| ----------------- | ---------------------------------------- | ---- | -------------------- |
| `id`              | `string`                                 | 是   | Tab 唯一标识         |
| `label`           | `string \| ((resource) => string)`       | 是   | Tab 显示标题         |
| `icon`            | `ReactNode \| ((resource) => ReactNode)` | 否   | Tab 图标             |
| `badge`           | `number \| ((resource) => number)`       | 否   | 徽章数字             |
| `disabled`        | `boolean`                                | 否   | 是否禁用             |
| `content`         | `ReactNode \| ((resource) => ReactNode)` | 否\* | 直接渲染的内容       |
| `contentRenderer` | `ComponentType<TabContentProps>`         | 否\* | 内容渲染组件         |
| `contentProps`    | `Omit<TabContentProps, 'resource'>`      | 否   | 传递给渲染组件的参数 |

\*注：`content` 和 `contentRenderer` 二选一

### HeaderConfig

| 属性             | 类型                                                         | 必填 | 说明                           |
| ---------------- | ------------------------------------------------------------ | ---- | ------------------------------ |
| `show`           | `boolean`                                                    | 否   | 是否显示 Header，默认 true     |
| `title`          | `string \| ((resource) => string)`                           | 否   | Header 标题                    |
| `extraInfo`      | `NameValueTableRow[] \| ((resource) => NameValueTableRow[])` | 否   | 键值对信息                     |
| `actions`        | `ReactNode[] \| ((resource) => ReactNode[])`                 | 否   | 操作按钮列表                   |
| `customRenderer` | `ComponentType<HeaderRendererProps>`                         | 否   | 自定义 Header 渲染组件         |
| `customProps`    | `Record<string, any>`                                        | 否   | 传递给自定义渲染组件的额外参数 |

### TabAreaActionsConfig

| 属性       | 类型                                         | 必填 | 默认值  | 说明                                     |
| ---------- | -------------------------------------------- | ---- | ------- | ---------------------------------------- |
| `show`     | `boolean`                                    | 否   | `true`  | 是否显示 Tab 区域操作按钮                |
| `position` | `'top' \| 'bottom'`                          | 否   | `'top'` | 操作按钮位置（仅在 `position='left'` 时生效） |
| `actions`  | `ReactNode[] \| ((resource) => ReactNode[])` | 否   | -       | 操作按钮列表                             |

**说明**：`tabAreaActions` 仅在 `position='left'` 布局时生效，用于在 Tab 列表区域放置操作按钮（如创建按钮），使布局更加紧凑美观。

### TabContentProps

```typescript
interface TabContentProps {
  resource?: KubeObjectInterface | null; // 自动传入的资源对象
  [key: string]: any; // 支持任意自定义参数
}
```

所有 Tab 内容组件都应接收此接口，`resource` 会自动传入。

## 布局模式

### position='top' (默认)

```
┌─────────────────────────────────────────────────────────┐
│  Header (可选)                                          │
│  ┌───────────────────────────────────────────────────┐  │
│  │ Title: xxx                            [复制按钮]   │  │
│  │ Name: xxx    Status: xxx    Age: xxx             │  │
│  └───────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────┤
│  ┌─────────┬─────────┬─────────┬─────────┐             │
│  │  Tab 1  │  Tab 2  │  Tab 3  │  Tab N  │             │
│  └─────────┴─────────┴─────────┴─────────┘             │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Tab 内容区域 (自动传入 resource)                        │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### position='left'

```
┌─────────────────────────────────────────────────────────┐
│  Header (可选)                                          │
├─────────────────────────────────────────────────────────┤
│  ┌──────────┬────────────────────────────────────────┐  │
│  │  Tab 1   │                                        │  │
│  │  Tab 2   │     Tab 内容区域                       │  │
│  │  Tab 3   │     (自动传入 resource)                │  │
│  │  Tab N   │                                        │  │
│  └──────────┴────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### position='left' + tabAreaActions (position='top')

```
┌─────────────────────────────────────────────────────────┐
│  Header (可选)                                          │
├─────────────────────────────────────────────────────────┤
│  ┌──────────┬────────────────────────────────────────┐  │
│  │ [+ 创建] │                                        │  │
│  ├──────────┤                                        │  │
│  │  Tab 1   │     Tab 内容区域                       │  │
│  │  Tab 2   │     (自动传入 resource)                │  │
│  │  Tab N   │                                        │  │
│  └──────────┴────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### position='left' + tabAreaActions (position='bottom')

```
┌─────────────────────────────────────────────────────────┐
│  Header (可选)                                          │
├─────────────────────────────────────────────────────────┤
│  ┌──────────┬────────────────────────────────────────┐  │
│  │  Tab 1   │                                        │  │
│  │  Tab 2   │     Tab 内容区域                       │  │
│  │  Tab N   │     (自动传入 resource)                │  │
│  ├──────────┤                                        │  │
│  │ [+ 创建] │                                        │  │
│  └──────────┴────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

## 资源加载流程

```
TabDetails (resourceLoader 配置)
    │
    ▼
ResourceLoader
    │
    ├── CRD.useGet(crdName)  ──→ 获取 CRD 定义
    │       │
    │       ├── 成功 ──→ 继续
    │       └── 失败 ──→ 显示错误
    │
    ▼
ResourceLoaderWithCrd
    │
    ├── crd.makeCRClass()  ──→ 创建资源类
    │
    ├── CRClass.useGet(name, namespace)  ──→ 获取资源实例
    │       │
    │       ├── 成功 ──→ 渲染 TabDetailsInner
    │       └── 失败 ──→ 显示错误
    │
    ▼
TabDetailsInner
    │
    └── 渲染 Header + Tabs + Content
```

## 嵌套设计

TabDetails 支持嵌套使用，内层 TabDetails 可以有不同的 `position` 配置：

```
TabDetails (position='top', resourceLoader={...})
├── Tab: 基本信息
├── Tab: 子网列表
│   └── TabDetails (position='left', resource={resource})  ← 嵌套
│       ├── Tab: subnet-1
│       │   └── 实例表格
│       ├── Tab: subnet-2
│       │   └── 实例表格
│       └── Tab: subnet-N
│           └── 实例表格
└── Tab: 路由表
```

## 状态管理

组件内部管理以下状态：

1. **资源加载状态**：自动管理 Loading 和 Error 状态
2. **activeTabId**：当前激活的 Tab ID
   - 初始化时使用 `defaultTab` 或第一个启用的 Tab
   - 用户点击 Tab 时自动更新

## 与 CustomResourceDetails 的对比

| 特性          | CustomResourceDetails    | TabDetails (增强版) |
| ------------- | ------------------------ | ------------------- |
| 资源加载      | ✅                       | ✅                  |
| Loading 状态  | ✅                       | ✅                  |
| Error 状态    | ✅                       | ✅                  |
| Header 显示   | ✅                       | ✅                  |
| extraInfo     | ✅                       | ✅                  |
| 内容组织      | extraSections (垂直堆叠) | Tabs (Tab 切换)     |
| 复制按钮      | ✅                       | ✅                  |
| 自定义 Header | ❌                       | ✅                  |
| 动态 badge    | ❌                       | ✅                  |
| 嵌套支持      | ❌                       | ✅                  |

## 样式设计

- 使用 MUI 组件库
- 遵循 Headlamp 设计规范
- 支持主题切换
- 响应式布局

## 扩展点

1. **自定义 Header 渲染**：通过 `header.customRenderer` 提供完全自定义的 Header
2. **自定义 Tab 内容**：通过 `contentRenderer` 提供任意 React 组件
3. **动态内容**：`label`、`badge`、`extraInfo` 等都支持函数形式，接收 `resource` 参数

## 性能考虑

1. **懒加载**：当前实现会在 Tab 切换时重新渲染内容
2. **资源缓存**：使用 Headlamp 的 useGet hook，自动缓存资源数据
3. **虚拟滚动**：对于大量 Tab 项，未来可添加虚拟滚动支持
