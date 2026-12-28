# 图标使用规范

## 概述

本文档规定了 kube-ovn-plugin 项目中图标的正确使用方式，旨在避免因图标库混用导致的运行时错误。

## 问题背景

### 常见错误

使用 `@mui/icons-material` 时会出现以下错误：

```
TypeError: can't access property "createSvgIcon", t is undefined
```

### 错误原因

- `@mui/icons-material` 依赖 Material-UI 的内部实现
- 在某些构建环境下（特别是插件系统），该依赖可能无法正确加载
- 与项目使用的图标系统不兼容

## 正确的图标使用方式

### 1. 导入方式

```tsx
// ✅ 正确 - 使用 @iconify/react
import { Icon } from '@iconify/react';

// ❌ 错误 - 不要使用 @mui/icons-material
import DeleteIcon from '@mui/icons-material/Delete';
```

### 2. 图标组件使用

```tsx
// ✅ 正确 - 使用 Icon 组件 + MDI 图标名
<Icon icon="mdi:delete" width={20} height={20} />

// ❌ 错误 - 不要使用 MUI 图标组件
<DeleteIcon fontSize="small" />
```

### 3. 在 Material-UI 组件中使用

#### IconButton 中的使用

```tsx
import IconButton from '@mui/material/IconButton';
import { Icon } from '@iconify/react';

// ✅ 正确
<IconButton size="small" onClick={handleDelete}>
  <Icon icon="mdi:delete" width={20} height={20} />
</IconButton>

// ❌ 错误
<IconButton size="small" onClick={handleDelete}>
  <DeleteIcon fontSize="small" />
</IconButton>
```

#### ActionButton 中的使用

```tsx
import ActionButton from '@kinvolk/headlamp-plugin/lib/CommonComponents/ActionButton';

// ✅ 正确
<ActionButton
  buttonStyle="menu"
  description={t('Delete')}
  icon="mdi:delete-variant"
  onClick={handleDelete}
/>

// ❌ 错误 - 不要传入 JSX 元素作为 icon
<ActionButton
  buttonStyle="menu"
  description={t('Delete')}
  icon={<DeleteIcon />}
  onClick={handleDelete}
/>
```

#### Button 中的使用

```tsx
import Button from '@mui/material/Button';
import { Icon } from '@iconify/react';

// ✅ 正确
<Button
  variant="contained"
  startIcon={<Icon icon="mdi:check" width={20} height={20} />}
  onClick={handleSave}
>
  保存
</Button>

// ❌ 错误
<Button
  variant="contained"
  startIcon={<CheckIcon />}
  onClick={handleSave}
>
  保存
</Button>
```

## 常用 MDI 图标参考

### 操作图标

| 功能 | 图标名称                             | 示例                              |
| ---- | ------------------------------------ | --------------------------------- |
| 添加 | `mdi:plus` 或 `mdi:plus-circle`      | `<Icon icon="mdi:plus-circle" />` |
| 删除 | `mdi:delete` 或 `mdi:delete-variant` | `<Icon icon="mdi:delete" />`      |
| 编辑 | `mdi:pencil` 或 `mdi:pencil-outline` | `<Icon icon="mdi:pencil" />`      |
| 保存 | `mdi:check` 或 `mdi:content-save`    | `<Icon icon="mdi:check" />`       |
| 取消 | `mdi:close` 或 `mdi:cancel`          | `<Icon icon="mdi:close" />`       |
| 搜索 | `mdi:magnify`                        | `<Icon icon="mdi:magnify" />`     |
| 刷新 | `mdi:refresh`                        | `<Icon icon="mdi:refresh" />`     |
| 下载 | `mdi:download`                       | `<Icon icon="mdi:download" />`    |
| 上传 | `mdi:upload`                         | `<Icon icon="mdi:upload" />`      |

### 状态图标

| 功能 | 图标名称                                 | 示例                                |
| ---- | ---------------------------------------- | ----------------------------------- |
| 成功 | `mdi:check-circle`                       | `<Icon icon="mdi:check-circle" />`  |
| 警告 | `mdi:alert` 或 `mdi:alert-outline`       | `<Icon icon="mdi:alert-outline" />` |
| 错误 | `mdi:close-circle` 或 `mdi:alert-circle` | `<Icon icon="mdi:alert-circle" />`  |
| 信息 | `mdi:information`                        | `<Icon icon="mdi:information" />`   |

### 导航图标

| 功能 | 图标名称          | 示例                              |
| ---- | ----------------- | --------------------------------- |
| 返回 | `mdi:arrow-left`  | `<Icon icon="mdi:arrow-left" />`  |
| 前进 | `mdi:arrow-right` | `<Icon icon="mdi:arrow-right" />` |
| 向上 | `mdi:arrow-up`    | `<Icon icon="mdi:arrow-up" />`    |
| 向下 | `mdi:arrow-down`  | `<Icon icon="mdi:arrow-down" />`  |
| 菜单 | `mdi:menu`        | `<Icon icon="mdi:menu" />`        |

更多图标请参考：[MDI 图标库](https://materialdesignicons.com/)

## Icon 组件属性

### 基础属性

```tsx
<Icon
  icon="mdi:delete" // 必需：图标名称
  width={24} // 可选：宽度（像素）
  height={24} // 可选：高度（像素）
  color="red" // 可选：颜色（CSS 颜色值）
  className="my-icon" // 可选：CSS 类名
  style={{ opacity: 0.5 }} // 可选：内联样式
/>
```

### 响应式尺寸

```tsx
// 在不同上下文中使用不同尺寸
// 小图标（表格操作按钮）
<Icon icon="mdi:delete" width={18} height={18} />

// 中等图标（按钮图标）
<Icon icon="mdi:delete" width={20} height={20} />

// 大图标（页面标题）
<Icon icon="mdi:rocket-launch" width={32} height={32} />
```

## 常见使用场景示例

### 1. 表格操作按钮

```tsx
import IconButton from '@mui/material/IconButton';
import { Icon } from '@iconify/react';

function TableActions({ item, onEdit, onDelete }) {
  return (
    <>
      <IconButton size="small" title="编辑" onClick={() => onEdit(item)}>
        <Icon icon="mdi:pencil" width={18} height={18} />
      </IconButton>
      <IconButton size="small" title="删除" onClick={() => onDelete(item)}>
        <Icon icon="mdi:delete" width={18} height={18} />
      </IconButton>
    </>
  );
}
```

### 2. 批量操作按钮

```tsx
import Button from '@mui/material/Button';
import { Icon } from '@iconify/react';

function BatchActions({ selectedCount, onDelete }) {
  return (
    <Button
      variant="contained"
      color="error"
      startIcon={<Icon icon="mdi:delete-multiple" width={20} height={20} />}
      onClick={onDelete}
      disabled={selectedCount === 0}
    >
      删除选中 ({selectedCount})
    </Button>
  );
}
```

### 3. 添加按钮

```tsx
import Button from '@mui/material/Button';
import { Icon } from '@iconify/react';

function AddButton({ onAdd }) {
  return (
    <Button
      variant="outlined"
      startIcon={<Icon icon="mdi:plus-circle" width={20} height={20} />}
      onClick={onAdd}
    >
      添加
    </Button>
  );
}
```

### 4. 状态指示

```tsx
import { Icon } from '@iconify/react';

function StatusIndicator({ status }) {
  const icons = {
    success: 'mdi:check-circle',
    warning: 'mdi:alert',
    error: 'mdi:close-circle',
    info: 'mdi:information',
  };

  const colors = {
    success: 'green',
    warning: 'orange',
    error: 'red',
    info: 'blue',
  };

  return (
    <Icon
      icon={icons[status] || 'mdi:help-circle'}
      color={colors[status] || 'gray'}
      width={20}
      height={20}
    />
  );
}
```

## 代码审查检查清单

在代码审查时，请检查以下项目：

- [ ] 没有使用 `import ... from '@mui/icons-material'`
- [ ] 所有图标都使用 `import { Icon } from '@iconify/react'`
- [ ] 图标名称使用 `mdi:` 前缀（如 `icon="mdi:delete"`）
- [ ] 为图标指定了合适的 `width` 和 `height` 属性
- [ ] 在 `IconButton` 中使用时，尺寸通常为 18-20px
- [ ] 在 `Button.startIcon` 中使用时，尺寸通常为 20-24px

## 迁移指南

### 从旧代码迁移

**旧代码：**

```tsx
import DeleteIcon from '@mui/icons-material/Delete';

function MyComponent() {
  return <DeleteIcon fontSize="small" />;
}
```

**新代码：**

```tsx
import { Icon } from '@iconify/react';

function MyComponent() {
  return <Icon icon="mdi:delete" width={20} height={20} />;
}
```

### 批量替换

在项目中批量替换旧图标引用：

```bash
# 查找所有使用 @mui/icons-material 的文件
grep -r "@mui/icons-material" /root/react/kube-ovn-plugin/src

# 替换导入语句
# 将: import DeleteIcon from '@mui/icons-material/Delete';
# 改为: import { Icon } from '@iconify/react';

# 替换图标使用
# 将: <DeleteIcon fontSize="small" />
# 改为: <Icon icon="mdi:delete" width={20} height={20} />
```

## 最佳实践

1. **统一使用 MDI 图标**：项目统一使用 Material Design Icons (MDI)，使用 `mdi:` 前缀
2. **指定尺寸**：始终为图标指定 `width` 和 `height` 属性
3. **语义化命名**：选择与功能语义相符的图标
4. **保持一致性**：在类似功能中使用相同的图标
5. **考虑可访问性**：为图标按钮添加 `title` 属性
6. **响应式设计**：根据上下文选择合适的图标尺寸

## 常见问题

### Q: 如何查找合适的图标？

A: 访问 [MDI 图标库](https://materialdesignicons.com/) 搜索功能关键词，然后使用 `mdi:图标名` 格式。

### Q: 图标尺寸应该设置为多少？

A:

- 表格操作按钮：18-20px
- 普通按钮图标：20-24px
- 标题图标：24-32px
- 状态指示器：16-20px

### Q: 如何自定义图标颜色？

A: 使用 `color` 属性或通过 `style` 设置：

```tsx
<Icon icon="mdi:delete" color="red" />
<Icon icon="mdi:delete" style={{ color: '#ff0000' }} />
```

### Q: 是否可以使用其他图标库？

A: 不建议。项目统一使用 MDI 图标库以确保一致性。如需其他图标，请先咨询团队。

## 参考资料

- [MDI 图标库官网](https://materialdesignicons.com/)
- [Iconify React 文档](https://iconify.design/react/)
- [Material-UI Icons 文档](https://mui.com/components/material-icons/)（参考但不使用）

## 版本历史

| 版本  | 日期       | 修改内容                   |
| ----- | ---------- | -------------------------- |
| 1.0.0 | 2026-03-08 | 初始版本，定义图标使用规范 |

---

**注意**：本规范是 kube-ovn-plugin 项目的重要技术规范，所有团队成员必须遵守。如有疑问或建议，请联系技术负责人。
