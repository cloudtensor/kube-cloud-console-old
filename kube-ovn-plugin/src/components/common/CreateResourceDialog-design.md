# CreateResourceDialog 组件设计文档

## 概述

`CreateResourceDialog` 是一个通用的资源创建/编辑对话框组件，支持两种通知显示模式：
- **clusterAction 模式**：通过 Headlamp 的 `clusterAction` 显示通知（需要 Activity 环境）
- **useSnackbar 模式**：通过 `notistack` 的 `useSnackbar` 显示通知（无需 Activity 环境）

## 组件架构

```
┌─────────────────────────────────────────────────────────────────┐
│                    CreateResourceDialog                         │
│                                                                 │
│  ┌─────────────────┐    ┌─────────────────────────────────┐    │
│  │  JsonInputForm  │    │        handleApply              │    │
│  │  (表单输入)      │    │                                 │    │
│  └─────────────────┘    │  useClusterAction=true:         │    │
│                         │    → clusterAction (通知)        │    │
│  ┌─────────────────┐    │                                 │    │
│  │  JSON Preview   │    │  useClusterAction=false:        │    │
│  │  (可选预览)      │    │    → useSnackbar (通知)         │    │
│  └─────────────────┘    └─────────────────────────────────┘    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## 两种使用方式

### 方式一：通过 launchCreateResourceDialog（使用 Activity）

**适用场景**：创建新资源、需要全屏展示、需要 clusterAction 通知

**特点**：
- 使用 `Activity.launch` 启动全屏 Activity
- 使用 `clusterAction` 显示通知
- 适合复杂的创建流程

**调用示例**：

```tsx
import { launchCreateResourceDialog } from '../common/CreateResourceDialog';

function CreateBackendGroupButton(props) {
  const { t, vpcName } = props;

  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({
      resourceName: t('Backend Group'),
      inputFields: backendGroupInputFields(t, vpcName),
      showPreview: true,
      maxWidth: 'md',
      applyFn: (data, cluster) => apply(data, cluster),
      getMessageFn: () => ({
        startMessage: () => t('Creating…'),
        successMessage: () => t('Created successfully.'),
        errorMessage: () => t('Creation failed.'),
      }),
    });
  }, [t, vpcName]);

  return (
    <CreateResourceButton
      resourceName={t('Backend Group')}
      onClickFn={onClickFn}
    />
  );
}
```

### 方式二：直接使用 CreateResourceDialog 组件（不使用 Activity）

**适用场景**：编辑现有资源、简单操作、需要更好的用户体验

**特点**：
- 不使用 `Activity.launch`，直接渲染 Dialog
- 使用 `useSnackbar` 显示通知
- 弹窗大小可自定义，体验更好

**调用示例**：

```tsx
import { CreateResourceDialog } from '../common/CreateResourceDialog';

function EditSelectorButton(props) {
  const { t, item, afterConfirm, buttonStyle } = props;
  const [open, setOpen] = useState(false);
  const [resRecord, setResRecord] = useState({});

  const inputFields = useMemo(() => [
    {
      id: '$.spec.selector',
      label: t('Selector Label'),
      placeholder: t('Select label from VPC'),
      required: true,
      inputType: 'selectFetch',
      // ... 其他配置
    },
  ], [t, item]);

  const handleClose = useCallback(() => {
    setOpen(false);
    if (afterConfirm) afterConfirm();
  }, [afterConfirm]);

  const applyFn = useCallback((data) => {
    return item.patch({ spec: { selector: data.spec.selector } });
  }, [item]);

  const getMessageFn = useCallback(() => ({
    title: () => t('Edit Selector'),
    startMessage: () => t('Updating selector…'),
    successMessage: () => t('Selector updated.'),
    errorMessage: () => t('Error updating selector.'),
  }), [t]);

  return (
    <>
      <ActionButton
        buttonStyle={buttonStyle}
        description={t('Edit Selector')}
        icon="mdi:tag-edit"
        onClick={() => setOpen(true)}
      />
      {open && (
        <CreateResourceDialog
          resourceName={t('Edit Selector')}
          inputFields={inputFields}
          showPreview={false}
          maxWidth={{ width: 'sm', height: 'auto' }}
          resRecord={resRecord}
          onClose={handleClose}
          applyFn={applyFn}
          getMessageFn={getMessageFn}
          useClusterAction={false}  // 关键：使用 useSnackbar
        />
      )}
    </>
  );
}
```

## 参数说明

### CreateResourceDialogProps

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `resourceName` | `string` | - | 资源名称，用于对话框标题 |
| `inputFields` | `InputFieldConfig[]` | - | 输入字段配置 |
| `postProcessor` | `JsonPostProcessor` | - | JSON 后处理器 |
| `resRecord` | `Record<string, Record<string, string>>` | - | 下拉选项数据 |
| `onClose` | `() => void` | - | 关闭回调 |
| `showPreview` | `boolean` | `true` | 是否显示 JSON 预览 |
| `extraJsonData` | `Record<string, any>` | - | 额外的 JSON 数据 |
| `clusterName` | `string` | - | 集群名称 |
| `maxWidth` | `DialogSize` | `'md'` | 对话框尺寸 |
| `applyItems` | `any[]` | - | 应用项目 |
| `applyFn` | `(data, cluster) => Promise` | `apply` | 自定义应用函数 |
| `getMessageFn` | `() => MessageRecord` | - | 消息函数 |
| `validateFunction` | `(props) => string` | - | 验证函数 |
| `GetResRecord` | `React.ComponentType` | - | 数据获取组件 |
| `useClusterAction` | `boolean` | `true` | 是否使用 clusterAction |

### getMessageFn 返回的消息对象

```typescript
interface MessageRecord {
  title?: (data: any, t: any) => string;        // 对话框标题
  titleIcon?: (data: any, t: any) => string;    // 标题图标
  startMessage?: (data: any, t: any) => string; // 开始消息
  successMessage?: (data: any, t: any) => string; // 成功消息
  errorMessage?: (data: any, t: any) => string; // 错误消息
  cancelledMessage?: (data: any, t: any) => string; // 取消消息
  failedMessage?: (data: any, t: any) => string; // 失败消息（单个）
  failedMessages?: (data: any, t: any) => string; // 失败消息（多个）
}
```

## 从 useClusterAction=true 转换到 useClusterAction=false

### 转换背景

当使用 `launchCreateResourceDialog` 时，内部会调用 `Activity.launch` 启动全屏 Activity。对于简单的编辑操作，这种方式：
1. 用户体验不好（全屏覆盖）
2. 操作本身不需要 Activity 的特性
3. 但需要保留通知功能

### 转换步骤

#### 步骤 1：添加状态管理

```tsx
// 原代码：使用 launchCreateResourceDialog
function EditSelectorButton(props) {
  const onClickFn = useCallback(() => {
    launchCreateResourceDialog({ ... });
  }, []);

  return <ActionButton onClick={onClickFn} />;
}

// 转换后：添加 open 状态
function EditSelectorButton(props) {
  const [open, setOpen] = useState(false);
  
  return (
    <>
      <ActionButton onClick={() => setOpen(true)} />
      {open && <CreateResourceDialog ... />}
    </>
  );
}
```

#### 步骤 2：提取 inputFields 为 useMemo

```tsx
// 原代码：在 onClickFn 内部定义
const onClickFn = useCallback(() => {
  const inputFields = [ ... ];
  launchCreateResourceDialog({ inputFields, ... });
}, []);

// 转换后：提取为 useMemo
const inputFields = useMemo(() => {
  return [ ... ];
}, [dependencies]);
```

#### 步骤 3：提取 applyFn 为 useCallback

```tsx
// 原代码：在 launchCreateResourceDialog 参数中定义
launchCreateResourceDialog({
  applyFn: (data) => {
    return item.patch({ spec: { selector: data.spec.selector } });
  },
});

// 转换后：提取为 useCallback
const applyFn = useCallback((data) => {
  return item.patch({ spec: { selector: data.spec.selector } });
}, [item]);
```

#### 步骤 4：提取 getMessageFn 为 useCallback

```tsx
// 原代码：在 launchCreateResourceDialog 参数中定义
launchCreateResourceDialog({
  getMessageFn: () => ({
    startMessage: () => t('Updating…'),
    successMessage: () => t('Updated.'),
    errorMessage: () => t('Error.'),
  }),
});

// 转换后：提取为 useCallback
const getMessageFn = useCallback(() => ({
  title: () => t('Edit Selector'),  // 添加 title
  startMessage: () => t('Updating…'),
  successMessage: () => t('Updated.'),
  errorMessage: () => t('Error.'),
}), [t]);
```

#### 步骤 5：添加 onClose 处理

```tsx
const handleClose = useCallback(() => {
  setOpen(false);
  if (afterConfirm) afterConfirm();
}, [afterConfirm]);
```

#### 步骤 6：使用 CreateResourceDialog 组件

```tsx
{open && (
  <CreateResourceDialog
    resourceName={t('Edit Selector')}
    inputFields={inputFields}
    showPreview={false}
    maxWidth={{ width: 'sm', height: 'auto' }}
    resRecord={resRecord}
    onClose={handleClose}
    applyFn={applyFn}
    getMessageFn={getMessageFn}
    useClusterAction={false}  // 关键参数
  />
)}
```

### 完整转换对照

| 原代码 | 转换后 |
|--------|--------|
| `launchCreateResourceDialog({...})` | `<CreateResourceDialog {...} />` |
| `afterConfirm` 参数 | `onClose` 回调中处理 |
| 无状态管理 | `useState` 管理 `open` |
| `inputFields` 在函数内 | `useMemo` 提取 |
| `applyFn` 在参数中 | `useCallback` 提取 |
| `getMessageFn` 在参数中 | `useCallback` 提取 |
| 默认 `useClusterAction=true` | 显式设置 `useClusterAction=false` |

### 转换检查清单

- [ ] 添加 `useState` 管理 `open` 状态
- [ ] 添加 `handleClose` 回调函数
- [ ] 将 `inputFields` 提取为 `useMemo`
- [ ] 将 `applyFn` 提取为 `useCallback`
- [ ] 将 `getMessageFn` 提取为 `useCallback`
- [ ] 添加 `getMessageFn` 的 `title` 字段
- [ ] 设置 `useClusterAction={false}`
- [ ] 条件渲染 `{open && <CreateResourceDialog />}`
- [ ] 导入 `CreateResourceDialog` 组件

## 最佳实践

### 何时使用哪种方式

| 场景 | 推荐方式 | 原因 |
|------|----------|------|
| 创建新资源 | `launchCreateResourceDialog` | 需要全屏展示，流程复杂 |
| 编辑现有资源 | `CreateResourceDialog` + `useClusterAction=false` | 简单操作，体验更好 |
| 需要预览 JSON | `launchCreateResourceDialog` | 全屏空间足够 |
| 简单表单编辑 | `CreateResourceDialog` + `useClusterAction=false` | 弹窗足够，无需全屏 |

### 弹窗尺寸建议

```tsx
// 小型弹窗：简单编辑
maxWidth={{ width: 'sm', height: 'auto' }}

// 中型弹窗：一般创建
maxWidth="md"

// 大型弹窗：复杂表单
maxWidth="lg"
```

## 相关文件

- `CreateResourceDialog.tsx` - 主组件
- `Form.tsx` - 表单组件
- `clusteraction-notification-analysis.md` - clusterAction 通知机制分析

## 参考资料

- [notistack 文档](https://notistack.com/)
- [Headlamp 插件开发指南](https://headlamp.dev/docs/latest/development/api/)
