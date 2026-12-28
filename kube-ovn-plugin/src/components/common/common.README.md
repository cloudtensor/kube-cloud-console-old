# Common Utilities

通用工具函数和组件。

## asyncAction

异步操作通知工具，使用 Headlamp 的 `clusterAction` 机制提供异步操作反馈。

### 功能特点

- 异步执行，不阻塞 UI
- 显示进度通知（底部 snackbar）
- 用户有 5 秒时间可以取消操作
- 自动显示成功/失败状态

### 函数签名

```typescript
function asyncAction(
  callback: () => Promise<void>,
  options: AsyncActionOptions
): void
```

### 参数说明

#### AsyncActionOptions

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `startMessage` | `string` | 是 | 操作开始时显示的消息 |
| `successMessage` | `string` | 是 | 操作成功时显示的消息 |
| `errorMessage` | `string` | 是 | 操作失败时显示的消息 |
| `cancelledMessage` | `string` | 否 | 用户取消时显示的消息 |
| `startUrl` | `string` | 否 | 操作开始时导航的 URL |
| `successUrl` | `string` | 否 | 操作成功时导航的 URL |
| `errorUrl` | `string` | 否 | 操作失败时导航的 URL |
| `cancelUrl` | `string` | 否 | 操作取消时导航的 URL |

### 使用示例

```typescript
import { asyncAction } from '../common';

// 删除资源
const handleDelete = () => {
  asyncAction(
    async () => {
      await resource.delete();
    },
    {
      startMessage: t('Deleting resource {{name}}…', { name: resourceName }),
      successMessage: t('Resource {{name}} deleted successfully.', { name: resourceName }),
      errorMessage: t('Failed to delete resource {{name}}.', { name: resourceName }),
    }
  );
};

// 创建资源
const handleCreate = () => {
  asyncAction(
    async () => {
      await createResource(newResource);
    },
    {
      startMessage: t('Creating resource…'),
      successMessage: t('Resource created successfully.'),
      errorMessage: t('Failed to create resource.'),
    }
  );
};

// 更新资源
const handleUpdate = () => {
  asyncAction(
    async () => {
      await resource.patch({ spec: newSpec });
    },
    {
      startMessage: t('Updating resource {{name}}…', { name: resourceName }),
      successMessage: t('Resource {{name}} updated successfully.', { name: resourceName }),
      errorMessage: t('Failed to update resource {{name}}.', { name: resourceName }),
    }
  );
};
```

---

## confirmAsyncAction

带确认对话框的异步操作工具，在执行操作前弹出确认对话框。

### 函数签名

```typescript
function confirmAsyncAction(
  callback: () => Promise<void>,
  options: ConfirmAsyncActionOptions
): void
```

### 参数说明

#### ConfirmAsyncActionOptions

继承 `AsyncActionOptions` 并添加：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `confirmMessage` | `string` | 是 | 确认对话框中显示的消息 |

### 使用示例

```typescript
import { confirmAsyncAction } from '../common';

// 删除资源（带确认）
const handleDelete = () => {
  confirmAsyncAction(
    async () => {
      await resource.delete();
    },
    {
      confirmMessage: t('Are you sure you want to delete {{name}}?', { name: resourceName }),
      startMessage: t('Deleting resource {{name}}…', { name: resourceName }),
      successMessage: t('Resource {{name}} deleted successfully.', { name: resourceName }),
      errorMessage: t('Failed to delete resource {{name}}.', { name: resourceName }),
    }
  );
};
```

---

## 使用场景对比

| 场景 | 推荐函数 | 说明 |
|------|----------|------|
| 创建资源 | `asyncAction` | 通常不需要确认 |
| 删除资源 | `confirmAsyncAction` | 需要用户确认 |
| 更新资源 | `asyncAction` | 通常不需要确认 |
| 危险操作 | `confirmAsyncAction` | 需要用户确认 |

---

## 与原有方式对比

### 原有方式（同步 alert）

```typescript
const handleDelete = async () => {
  if (confirm('确认删除？')) {
    try {
      await resource.delete();
      alert('删除成功');  // 阻塞 UI
    } catch (error) {
      alert('删除失败');  // 阻塞 UI
    }
  }
};
```

**问题**：
- `alert()` 阻塞 UI，用户需要手动关闭
- 无法取消正在进行的操作
- 用户体验较差

### 新方式（异步通知）

```typescript
const handleDelete = () => {
  confirmAsyncAction(
    async () => {
      await resource.delete();
    },
    {
      confirmMessage: '确认删除？',
      startMessage: '正在删除…',
      successMessage: '删除成功',
      errorMessage: '删除失败',
    }
  );
};
```

**优点**：
- 不阻塞 UI
- 用户可以在 5 秒内取消操作
- 底部 snackbar 自动消失
- 用户体验更好

---

## 注意事项

1. **回调函数必须是异步的**：`callback` 参数必须是返回 `Promise<void>` 的异步函数。

2. **错误处理**：`asyncAction` 会自动捕获错误并显示错误消息，无需在回调中手动处理。

3. **取消操作**：用户有 5 秒时间可以取消操作，取消后回调不会执行。

4. **导航**：如果提供了 `startUrl`/`successUrl`/`errorUrl`，会在相应时机导航到指定 URL。

5. **国际化**：消息参数支持使用 `t()` 函数进行国际化。
