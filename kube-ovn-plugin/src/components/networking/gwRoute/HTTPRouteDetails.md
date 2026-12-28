# HTTPRoute 详情页 - Path Matches 和 BackendRefs 管理组件

## 概述

HTTPRoute 详情页组件用于管理 Gateway API 中的 HTTPRoute 资源的路径匹配规则（Path Matches）和后端引用（Backend References）。该组件提供了批量新增、删除以及可视化展示功能，采用左右布局分别显示 Matches 和 BackendRefs。

## 技术栈

- **框架**: React
- **Kubernetes API**: Gateway API v1 (gateway.networking.k8s.io/v1)
- **状态管理**: React Hooks (useState, useMemo, useCallback)
- **UI 组件**: Material-UI, ItemsDialog, MultiRowFormEditorV2
- **国际化**: i18n (useTranslation)

## 数据模型

### HTTPRoute 资源结构

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: gwl-001
spec:
  parentRefs:
    - name: gw-001
      sectionName: gwl-001
  hostnames:
    - '*'
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /api
          headers:
            - name: host
              value: web.example.com
      backendRefs:
        - name: main-service
          port: 80
          weight: 90
        - name: canary-service
          port: 80
          weight: 10
```

### 虚拟对象定义

#### 1. MatchPath 虚拟对象

对应 HTTPRoute 中 `spec.rules[0].matches` 数组中的每一项的 `path` 字段。

```typescript
interface MatchPathInterface {
  spec: {
    type: string; // PathMatch, PathPrefix, Exact, RegularExpression
    value: string; // 路径值，如 "/api"
    status: string; // available, new, deleted
  };
}
```

#### 2. BackendRef 虚拟对象

对应 HTTPRoute 中 `spec.rules[0].backendRefs` 数组中的每一项。

```typescript
interface BackendRefInterface {
  spec: {
    group: string; // API Group (空字符串表示 core API，可选)
    kind: string; // 资源类型 (默认 Service，可选，通常不设置)
    name: string; // 后端服务名称
    port: number; // 端口号
    weight: number; // 流量权重 (0-100)
    status: string; // available, new, deleted
  };
}
```

**注意**: 根据 Gateway API 规范，`kind` 字段默认为 `Service`，不需要在请求中显式设置。`group` 字段也是可选的。

#### 3. Rule 虚拟对象

对应 HTTPRoute 中 `spec.rules[0]`，包含 matches 和 backendRefs 列表。

```typescript
interface RuleInterface {
  spec: {
    status: string;
    matches: MatchPath[];
    backendRefs: BackendRef[];
  };
}
```

## 状态管理

### 状态类型定义

```typescript
const ITEM_STATUS = {
  AVAILABLE: 'available', // 已存在的项目
  NEW: 'new', // 新增的项目
  DELETED: 'deleted', // 已标记删除的项目
} as const;
```

### 状态流转

```
[available] ←→ [deleted] (删除操作)
    ↑
    | (新增操作)
    |
[new] ←→ [deleted] (撤销删除)
```

## 核心功能模块

### 1. 数据获取

#### `getRule(routeItem, status = 'available')`

从 HTTPRoute 资源中提取第一个 rule 并转换为 Rule 虚拟对象。

**参数**:

- `routeItem`: HTTPRoute 的 KubeObject
- `status`: 默认状态 (默认: 'available')

**返回值**: Rule 对象，包含 `matcheItems` 和 `backendRefItems`

**实现逻辑**:

```typescript
1. 从 routeItem 提取 spec.rules[0]
2. 处理可能的嵌套数组结构 (KubeObject jsonData 特性)
3. 创建 Rule 虚拟对象
4. 调用 getMatchList 提取 matches
5. 调用 getBackendRefList 提取 backendRefs
```

#### `getRuleList(routeItem, changeDataFn, status = 'available')`

从 HTTPRoute 资源中提取所有 rules 并转换为 Rule 虚拟对象列表。

**实现逻辑**:

```typescript
1. 从 routeItem 提取 spec.rules
2. 遍历每个 rule，处理可能的嵌套数组结构
3. 为每个 rule 创建 Rule 虚拟对象
4. 提取 matches 和 backendRefs 到对应属性
```

### 2. Path Matches CRUD

#### `getMatchList(ruleItem, matchesData, changeDataFn, startIndex = 0, status = 'available')`

将原始 matches 数据转换为 MatchPath 虚拟对象列表。

**数据结构**:

- 输入: 支持两种格式
  - 格式 1 (从 HTTPRoute 提取): `[{ path: { type: 'PathPrefix', value: '/' } }]`
  - 格式 2 (用户新增): `[{ type: 'PathPrefix', value: '/' }]`
- 输出: `MatchPath[]` 虚拟对象列表

**实现逻辑**:

```typescript
1. 兼容两种输入数据格式
2. 提取 type 字段 (pathItem.path?.type || pathItem.type || 'PathPrefix')
3. 提取 value 字段 (pathItem.path?.value ?? pathItem.value ?? '')
4. 类型验证: 确保 value 是字符串类型，否则设置为空字符串并输出警告
5. 创建 MatchPath 虚拟对象并设置相关属性
```

#### `newMatchPaths(routeItem, matchList, changeDataFn, startIndex)`

批量新增 MatchPath。

**参数**:

- `routeItem`: HTTPRoute 对象
- `matchList`: 格式 `[{ type: 'PathPrefix', value: '/api' }, ...]`
- `changeDataFn`: 状态更新函数
- `startIndex`: 起始索引

**实现逻辑**:

```typescript
1. 调用 getMatchList 创建 status='new' 的 MatchPath 列表
2. 通过 changeDataFn 将新项追加到现有列表
```

#### `deleteMatchPath(matchItem)`

删除单个 MatchPath。

**实现逻辑**:

```typescript
1. 标记 status = 'deleted'
2. 通过 changeDataFn 更新列表中的对应项
```

#### `deleteMatchPaths(matchItems)`

批量删除 MatchPath。

**实现逻辑**:

```typescript
1. 标记所有项 status = 'deleted'
2. 通过 changeDataFn 一次性更新列表
```

### 3. BackendRefs CRUD

#### `getBackendRefList(ruleItem, backendList, changeDataFn, startIndex = 0, status = 'available')`

将原始 backendRefs 数据转换为 BackendRef 虚拟对象列表。

#### `newBackendRefs(routeItem, backendList, changeDataFn, startIndex)`

批量新增 BackendRef。

**参数**:

- `routeItem`: HTTPRoute 对象
- `backendList`: 格式 `[{ name: 'service1', port: 80, weight: 100 }, ...]`
- `changeDataFn`: 状态更新函数
- `startIndex`: 起始索引

#### `deleteBackendRef(backendItem)`

删除单个 BackendRef。

#### `deleteBackendRefs(backendItems)`

批量删除 BackendRef。

### 4. 数据持久化

#### `httpRoutePatch(routeItem, matchItems, backendItems)`

保存 matches 和 backendRefs 的变更到 Kubernetes。

**实现逻辑**:

```typescript
1. 过滤 matchItems，排除 status='deleted' 的项
2. 过滤 backendItems，排除 status='deleted' 的项
3. 构建符合 Gateway API 规范的 patch 数据
4. 调用 routeItem.patch() 提交变更
```

**Patch 数据结构**:

```typescript
{
  spec: {
    'rules[0].matches': [
      { path: { type: 'PathPrefix', value: '/api' } }
    ],
    'rules[0].backendRefs': [
      { name: 'service1', port: 80, weight: 100 }
      // 注意：不包含 kind 字段，Gateway API 默认使用 Service
    ]
  }
}
```

## UI 组件

### 主组件 `HttpRouteDetails`

**布局**: 左右两个独立的 ItemsDialog

```tsx
<Box sx={{ display: 'flex', gap: 2, height: '100%' }}>
  {/* 左侧: Path Matches */}
  <CRIProvider crdName="httproutes.gateway.networking.k8s.io">
    <ItemsDialog
      title="Path Matches"
      getTableListData={getMatchPathList}
      newTableItems={newMatchPaths}
      onSave={...}
      addButton={AddMatchPathButton}
      itemsColumns={matchPathDisplayCols}
      actions={matchPathActions}
      deleteMultipleButtonProps={deleteMultipleMatchPathsButtonProps}
    />
  </CRIProvider>

  {/* 右侧: Backend References */}
  <CRIProvider crdName="httproutes.gateway.networking.k8s.io">
    <ItemsDialog
      title="Backend References"
      getTableListData={getBackendRefList}
      newTableItems={newBackendRefs}
      onSave={...}
      addButton={AddBackendRefButton}
      itemsColumns={backendRefDisplayCols}
      actions={backendRefActions}
      deleteMultipleButtonProps={deleteMultipleBackendRefsButtonProps}
    />
  </CRIProvider>
</Box>
```

### 批量添加组件

#### `AddMatchPathButton`

使用 `MultiRowFormEditorV2` 实现批量添加路径匹配规则。

**字段配置**:

- `type`: 下拉选择 (PathMatch, PathPrefix, Exact, RegularExpression)
- `value`: 文本输入，校验必须以 `/` 开头

**行为配置**:

- 最小行数: 1
- 最大行数: 10

#### `AddBackendRefButton`

使用 `MultiRowFormEditorV2` 实现批量添加后端引用。

**字段配置**:

- `name`: 下拉选择 (BackendGroupDataProvider 动态加载服务列表)
- `port`: 依赖 name 字段的下拉选择端口号
- `weight`: 数字输入 (0-100)

**VPC Name 获取**:

```typescript
从 routeItem.spec.gatewayClassName 提取:
示例: "vpc-2ad3215f-subnet-c4f3fc58" → "vpc-2ad3215f"
```

**行为配置**:

- 最小行数: 1
- 最大行数: 20

### 列表显示配置

#### `matchPathDisplayCols`

Path Matches 列表显示列定义。

| 列名   | JSONPath     | 类型   | 说明                                            |
| ------ | ------------ | ------ | ----------------------------------------------- |
| Type   | .spec.type   | string | PathMatch, PathPrefix, Exact, RegularExpression |
| Value  | .spec.value  | string | 路径值                                          |
| Status | .spec.status | string | available, new, deleted                         |

#### `backendRefDisplayCols`

BackendRefs 列表显示列定义。

| 列名   | JSONPath     | 类型   | 说明                              |
| ------ | ------------ | ------ | --------------------------------- |
| Group  | .spec.group  | string | API Group (空字符串表示 core API) |
| Kind   | .spec.kind   | string | 资源类型 (默认 Service)           |
| Name   | .spec.name   | string | 后端服务名称                      |
| Port   | .spec.port   | number | 端口号 (1-65535)                  |
| Weight | .spec.weight | number | 流量权重 (0-100)                  |
| Status | .spec.status | string | available, new, deleted           |

### 行操作配置

#### `matchPathActions`

单行删除操作。

```typescript
[
  {
    action: 'delete',
    onClick: (item, rowData, handleMenuClose) => {
      deleteMatchPath(item);
      handleMenuClose();
    },
  },
];
```

#### `backendRefActions`

单行删除操作（同上）。

## 数据验证

### Path Match 验证

```typescript
value: {
  required: true,
  validation: (value) => {
    if (!value || value.trim().length === 0) {
      return { isValid: false, message: 'Path value is required' };
    }
    if (!value.startsWith('/')) {
      return { isValid: false, message: 'Path must start with /' };
    }
    return { isValid: true, message: '' };
  }
}
```

### BackendRef 验证

```typescript
port: {
  required: true,
  validation: (value) => {
    const numValue = Number(value);
    if (isNaN(numValue)) {
      return { isValid: false, message: 'Port must be a number' };
    }
    if (numValue < 1 || numValue > 65535) {
      return { isValid: false, message: 'Port must be between 1 and 65535' };
    }
    return { isValid: true, message: '' };
  }
}

weight: {
  required: true,
  validation: (value) => {
    const numValue = Number(value);
    if (isNaN(numValue)) {
      return { isValid: false, message: 'Weight must be a number' };
    }
    if (numValue < 0 || numValue > 100) {
      return { isValid: false, message: 'Weight must be between 0 and 100' };
    }
    return { isValid: true, message: '' };
  }
}
```

## 使用示例

### 基本使用

```tsx
import { HttpRouteDetails } from './networking/gwRoute/HttpRoute';

function HttpRoutePage() {
  const resource = useKubeObject('httproute-xxx');

  return <HttpRouteDetails resource={resource} />;
}
```

### 自定义集成

如需单独使用某个功能模块：

```tsx
// 使用新增 MatchPath 功能
import { newMatchPaths, getMatchList } from './networking/gwRoute/HttpRoute';

function MyComponent() {
  const [matches, setMatches] = useState([]);

  const handleAdd = () => {
    const newMatches = [{ type: 'PathPrefix', value: '/new-path' }];
    newMatchPaths(routeItem, newMatches, setMatches, matches.length);
  };

  return <button onClick={handleAdd}>Add Match</button>;
}
```

## 注意事项

1. **规则范围**: 当前仅处理 `rules[0]`，不支持多规则管理
2. **状态同步**: Matches 和 BackendRefs 的保存操作会同时更新两个列表
3. **VPC 依赖**: BackendRef 的服务选择依赖正确的 VPC 配置
4. **资源版本**: ItemsDialog 使用 `resourceVersion` 检测资源变更
5. **批量操作**: 删除和新增操作都支持批量处理
6. **Patch 策略**: 使用 JSON Patch 方式更新资源，避免覆盖其他字段
7. **BackendRef 的 kind 字段**: 根据 Gateway API 规范，`kind` 默认为 `Service`，不需要在请求中显式设置。`group` 字段也是可选的

## 扩展建议

### 1. 支持多规则管理

修改 `getRule` 以支持索引参数：

```typescript
function getRule(routeItem, ruleIndex = 0, status = 'available') {
  // ...
}
```

### 2. 添加 Headers 匹配

扩展 MatchPath 虚拟对象：

```typescript
interface MatchPathInterface {
  spec: {
    type: string;
    value: string;
    headers: { name: string; value: string }[];
    status: string;
  };
}
```

### 3. 支持 BackendRef 的 Group/Kind

扩展 BackendRef 虚拟对象：

```typescript
interface BackendRefInterface {
  spec: {
    group: string;
    kind: string;
    name: string;
    port: number;
    weight: number;
    status: string;
  };
}
```

## 相关文档

- [Gateway API 官方文档](https://gateway-api.sigs.k8s.io/)
- [HTTPRoute 规范](https://gateway-api.sigs.k8s.io/reference/spec/#gateway.networking.k8s.io/v1.HTTPRoute)
- [ItemsDialog 组件文档](./ItemsDialog.md)
- [MultiRowFormEditorV2 组件文档](./MultiRowFormEditorV2.md)
