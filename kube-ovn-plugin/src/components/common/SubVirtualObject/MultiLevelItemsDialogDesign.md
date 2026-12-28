# MultiLevelItemsDialog 设计与原理

## 概述

`MultiLevelItemsDialog` 是一个用于处理 Kubernetes 资源中**两层嵌套子对象**的 Dialog 组件。它扩展了 ItemsDialog 的功能,支持一级子对象(Rule)和二级子对象(matches/backendRefs)的管理,提供完整的增删改查功能。

**核心特点**:

- 支持两层嵌套子对象结构(Rule → matches/backendRefs)
- 左侧显示 Rule 列表,带状态标签(available/new/modified/deleted)
- 右侧 Tab 切换显示二级子对象
- 子对象修改自动触发父级 Rule 状态为 modified
- 统一保存机制,一次性 patch 所有 Rule 及子对象
- **支持 Rule 一级目录按钮排序**（非只读模式下自动启用）
- **删除按钮悬停显示 + 二次确认**（防止误操作）
- **已删除 Rule 支持恢复**（绿色恢复按钮，恢复后状态为 modified）
- **应用成功后状态重置为 available**

---

## 设计目标

1. **多层嵌套管理**: 处理两层嵌套的子对象结构,如 HTTPRoute.rules[matches/backendRefs]
2. **状态传播**: 子对象修改自动触发父级 Rule 状态变更
3. **统一保存**: 所有变更延迟到保存时统一 patch 父对象
4. **批量操作**: 支持 Rule 和子对象的批量添加、删除
5. **UI 分离**: 左侧 Rule 列表,右侧 Tab 切换二级子对象
6. **按钮排序**: 支持通过向上/向下按钮调整 Rule 顺序,非只读模式下自动启用
7. **防误删除**: 删除按钮悬停显示 + 二次确认对话框
8. **恢复机制**: 所有已删除的 Rule 恢复时都设置为 modified 状态

---

## 架构设计

### 组件层次结构

```
MultiLevelItemsDialog (Dialog 包装)
├── RuleList (左侧 Rule 列表)
│   ├── Rule 1 [status]
│   ├── Rule 2 [status]
│   └── Rule 3 [status]
├── Tabs (右侧 Tab 导航)
│   ├── Tab: matches
│   └── Tab: backendRefs
└── ItemsDialog (二级子对象)
    ├── ResourceListView
    └── DialogActions (统一保存)
```

### 数据流

```
父对象(HTTPRoute)
    ↓
getRuleListData() → Rule 虚拟对象列表
    ↓
RuleList 显示 Rule 列表(带状态)
    ↓
选中 Rule 1
    ↓
getTableListData() → 子对象列表(matches/backendRefs)
    ↓
ItemsDialog 显示子对象
    ↓
用户修改子对象
    ↓
子对象 status 变更 + Rule 自动标记为 modified
    ↓
点击保存 → 遍历所有 Rule,patch HTTPRoute
```

### 组件职责

| 组件                  | 职责                                          |
| --------------------- | --------------------------------------------- |
| MultiLevelItemsDialog | 对外接口,管理状态,协调子组件                  |
| RuleList              | 显示 Rule 列表,处理 Rule 操作(添加/删除/排序) |
| Tabs                  | Tab 导航,切换二级子对象                       |
| ItemsDialog           | 复用 ItemsDialog 管理二级子对象               |

---

## 核心概念

### 1. 两层嵌套结构

以 HTTPRoute 为例:

```
HTTPRoute (父对象)
└── rules (一级子对象: Rule)
    ├── matches (二级子对象: MatchPath)
    └── backendRefs (二级子对象: BackendRef)
```

### 2. 状态标记体系

#### Rule 状态

| 状态        | 说明           | 触发条件                   |
| ----------- | -------------- | -------------------------- |
| `available` | 已存在且未修改 | 从服务器获取的原始数据     |
| `new`       | 新添加的 Rule  | 用户添加的 Rule            |
| `modified`  | 已修改的 Rule  | 用户修改了 Rule 或其子对象 |
| `deleted`   | 已删除的 Rule  | 用户删除了 Rule            |

#### 子对象状态

子对象的状态与父级 Rule 状态联动:

| 子对象操作 | Rule 状态变化     |
| ---------- | ----------------- |
| 添加子对象 | Rule → `modified` |
| 修改子对象 | Rule → `modified` |
| 删除子对象 | Rule → `modified` |

### 3. 状态变化流程

```
用户操作                    Rule 状态
───────────────────────────────────────
添加 Rule                   new
修改 Rule                   modified
删除 Rule                   deleted
恢复 deleted 的 Rule        modified
修改子对象                  modified
应用保存                    available
```

### 4. 未保存修改检测

组件提供 `onHasChanges` 回调，用于检测 Rule 列表中是否有未保存的修改：

```typescript
onHasChanges?: (hasChanges: boolean) => void;
```

**检测逻辑**：

组件内部使用 `useMemo` 检测 Rule 列表中是否存在以下状态的 Rule：

```typescript
const hasChanges = useMemo(() => {
  return ruleListData.some(
    rule =>
      rule.jsonData?.spec?.status === 'new' ||
      rule.jsonData?.spec?.status === 'modified' ||
      rule.jsonData?.spec?.status === 'deleted'
  );
}, [ruleListData]);
```

**使用场景**：

- 防止用户在未保存时切换 Tab
- 防止用户在未保存时关闭页面
- 提供未保存状态的 UI 反馈

---

## Rule 列表显示

### 左侧 Rule 列表

```
┌─────────────────────┐
│ Rules        [+]    │ ← 添加按钮 (addRuleButton)
├─────────────────────┤
│ ↑↓ Rule 1  [modified]×│ ← 排序按钮 + 选中状态 + 删除按钮
│ ↑↓ Rule 2  [new]×     │
│ ↑↓ Rule 3  [deleted]  │ ← deleted 状态无删除按钮
│ ↑↓ Rule 4       ×     │
└─────────────────────┘
```

**按钮排序**：

- 非只读模式下，**排序按钮**（↑↓ 图标）可以调整 Rule 顺序
- 点击 Rule 文本区域可以选中并切换到对应的二级子对象
- 排序时，当前选中的 Rule 索引会自动更新
- 排序操作会触发 `onReorder` 回调（如果提供）

**交互设计**：

- **排序按钮**：仅在非只读模式下显示，用于按钮排序
- **点击区域**：点击 Rule 文本区域可选中该 Rule 并显示右侧内容
- **删除按钮**：点击删除按钮删除 Rule

### Rule 操作功能

#### 1. 添加 Rule

通过 `addRuleButton` 参数传递添加按钮组件：

```typescript
addRuleButton: props => <AddRuleButton {...props} resName="Rules" />;
```

**重要**：`addRuleButton` 必须是一个**函数组件**，不能是 JSX 元素：

```typescript
// ✅ 正确写法
addRuleButton={(props: any) => <AddRuleButton {...props} resName={t('Rule')} />}

// ❌ 错误写法
addRuleButton={<AddRuleButton resName={t('Rule')} />}
```

- 点击 "+" 按钮弹出添加 Rule 的对话框
- 添加成功后,新 Rule 的状态为 `new`
- 新 Rule 自动插入到列表末尾
- 只支持**单个添加**，不支持批量添加

#### 2. 删除 Rule

通过 `ruleActions` 参数传递删除操作组件：

```typescript
ruleActions: [
  props => (
    <IconButton
      size="small"
      title={t('Delete')}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        props.onDelete?.(props.index);
      }}
    >
      <DeleteIcon fontSize="small" />
    </IconButton>
  ),
];
```

**重要**：`ruleActions` 必须是一个**函数组件数组**，不能是对象数组：

```typescript
// ✅ 正确写法
ruleActions={[
  (props: any) => (
    <IconButton
      size="small"
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        props.onDelete?.(props.index);
      }}
    >
      <DeleteIcon fontSize="small" />
    </IconButton>
  ),
]}

// ❌ 错误写法
ruleActions={ruleActions(t)}  // 这是一个对象数组
```

- 每行 Rule 右侧显示 "×" 删除按钮
- 点击删除按钮时:
  - 如果 Rule 状态为 `new`：直接从列表中移除
  - 如果 Rule 状态为 `available`/`modified`：标记状态为 `deleted`
- 已标记 `deleted` 的 Rule 不显示删除按钮
- 只支持**单个删除**，不支持批量删除

#### 3. 选择 Rule

- 点击 Rule 行可选中该 Rule
- 选中后右侧显示对应的二级子对象（matches/backendRefs）
- 切换 Rule 时自动重置到第一个 Tab
- 选中状态高亮显示

#### 4. Rule 排序

通过**排序按钮**（↑↓ 图标）可以调整 Rule 顺序：

```typescript
// MultiLevelItemsDialog 支持 onReorder 回调
<MultiLevelItemsDialog
  onReorder={(oldIndex, newIndex) => {
    console.log(`Rule moved from ${oldIndex} to ${newIndex}`);
  }}
  // ...其他 props
/>
```

**实现细节**：

- 使用向上/向下按钮实现排序
- 只在非只读模式下启用排序功能
- 排序按钮（↑↓ 图标）用于调整顺序
- 点击 Rule 文本区域用于选中切换
- 排序时自动更新选中的 Rule 索引
- 排序完成后调用 `onReorder` 回调（可选）

**重要**：

- 排序按钮和点击区域是分离的，互不干扰
- 只读模式下不显示排序按钮，排序功能自动禁用

### 状态标签颜色

| 状态        | 颜色                  | 说明           |
| ----------- | --------------------- | -------------- |
| `available` | 默认                  | 已存在且未修改 |
| `new`       | `info.main` (蓝色)    | 新添加的 Rule  |
| `modified`  | `warning.main` (橙色) | 已修改的 Rule  |
| `deleted`   | `error.main` (红色)   | 已删除的 Rule  |

---

## 删除与恢复功能

### 设计理念

为了防止用户误操作删除重要的 Rule，同时提供撤销删除的机制，实现了以下功能：

1. **悬停显示删除按钮**：删除按钮默认隐藏，鼠标悬停在列表项上时才显示
2. **删除二次确认**：点击删除按钮时弹出确认对话框
3. **恢复已删除的 Rule**：已删除的 Rule 可以恢复，恢复按钮为绿色

### 删除功能实现

#### 1. 悬停显示删除按钮

**实现原理**：

- 删除按钮容器默认 `opacity: 0`
- 通过 CSS 选择器 `&:hover .rule-delete-button` 控制悬停时显示
- 删除按钮图标使用红色 (`error.main`) 颜色

**代码示例**：

```tsx
<Box
  sx={{
    ml: 1,
    opacity: 0,
    transition: 'opacity 0.2s ease-in-out',
    '& .MuiIconButton-root': {
      color: 'error.main',
    },
  }}
  className="rule-delete-button"
>
  <RuleActionComponent item={rule} index={index} onDelete={handleDeleteRule} />
</Box>
```

**悬停触发**：

```tsx
<Box
  sx={{
    // ... 其他样式
    '&:hover': {
      bgcolor: isSelected ? 'action.selected' : 'action.hover',
      '& .rule-delete-button': {
        opacity: 1,  // 悬停时显示删除按钮
      },
    },
  }}
>
```

#### 2. 删除二次确认对话框

**组件结构**：

```tsx
function DeleteConfirmDialog({
  open,
  onClose,
  onConfirm,
  ruleIndex,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  ruleIndex: number;
}) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{t('Confirm Delete')}</DialogTitle>
      <DialogContent>
        <Typography variant="body1">
          {t('Are you sure you want to delete Rule {{index}}?', { index: ruleIndex + 1 })}
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t('Cancel')}</Button>
        <Button onClick={onConfirm} color="error" variant="contained">
          {t('Delete')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
```

**删除流程**：

```
用户点击删除按钮
    ↓
RuleList 调用 handleDeleteClick(index)
    ↓
设置 pendingDeleteIndex + 打开删除确认对话框
    ↓
用户点击 "Delete" 按钮
    ↓
handleConfirmDelete 被调用
    ↓
调用 handleDeleteRule(pendingDeleteIndex)
    ↓
标记 Rule 为 deleted 状态
    ↓
关闭对话框，清空 pendingDeleteIndex
```

**删除处理逻辑**：

```tsx
const handleDeleteRule = useCallback(
  (index: number) => {
    if (isReadOnly()) return;

    setRuleListData(prev => {
      const updated = [...prev];
      const rule = updated[index];

      // 统一标记为 deleted
      rule.jsonData.spec.status = 'deleted';

      return updated;
    });
  },
  [isReadOnly]
);
```

### 恢复功能实现

#### 1. 恢复按钮显示

**显示条件**：

- Rule 状态为 `deleted`
- 非只读模式
- 默认隐藏，悬停时淡入显示

**按钮样式**：

- 绿色图标 (`success.main`)
- 悬停时颜色加深 (`success.dark`)
- 使用 Material-UI 的 refresh/rotate-left 图标

**代码示例**：

```tsx
{
  !isReadOnly() && status === 'deleted' && (
    <Box
      sx={{
        ml: 1,
        opacity: 0,
        transition: 'opacity 0.2s ease-in-out',
      }}
      className="rule-restore-button"
    >
      <Box
        component="button"
        onClick={e => {
          e.stopPropagation();
          handleRestoreRule?.(index);
        }}
        title={t('Restore')}
        sx={{
          p: 0.5,
          border: 'none',
          bgcolor: 'transparent',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'success.main',
          '&:hover': {
            color: 'success.dark',
          },
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z" />
        </svg>
      </Box>
    </Box>
  );
}
```

#### 2. 恢复逻辑

**智能恢复策略**：

```tsx
const handleRestoreRule = useCallback(
  (index: number) => {
    if (isReadOnly()) return;

    setRuleListData(prev => {
      const updated = [...prev];
      const rule = updated[index];

      // 恢复时，始终标记为 modified
      // 不管之前是什么状态（available/new），恢复后都应该显示为已修改
      rule.jsonData.spec.status = 'modified';

      return updated;
    });
  },
  [isReadOnly]
);
```

**统一恢复策略**：

- 所有已删除的 Rule 恢复时都设置为 `modified` 状态
- 不管 Rule 之前是 `available`、`new` 还是 `modified` 状态
- 恢复为 `modified` 表示用户对该 Rule 进行了修改（删除后又恢复）

**状态变化**：

```
删除操作：available/new/modified → deleted
恢复操作：deleted → modified
应用操作：所有状态 → available
```

### UI 交互细节

#### 删除状态的 Rule

**视觉表现**：

- 透明度降低 (`opacity: 0.5`)
- 状态标签显示 "deleted"
- 不显示排序按钮
- 显示绿色恢复按钮（悬停时）
- 列表项不可点击编辑

**代码实现**：

```tsx
<Box
  onClick={() => onSelectRule(index)}
  sx={{
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    cursor: status === 'deleted' ? 'default' : 'pointer',
    opacity: status === 'deleted' ? 0.5 : 1,
  }}
>
```

#### 排序按钮控制

```tsx
{
  /* 排序按钮：只在非只读模式下显示，且状态不是 deleted */
}
{
  !isReadOnly() && status !== 'deleted' && (
    <ReorderButtons
      index={index}
      totalLength={totalLength}
      onMoveUp={() => onMoveUp?.()}
      onMoveDown={() => onMoveDown?.()}
      disabled={isReadOnly()}
    />
  );
}
```

### 防误操作设计

| 防护措施           | 实现方式                 |
| ------------------ | ------------------------ |
| 悬停才显示删除按钮 | `opacity: 0` + `&:hover` |
| 红色删除图标       | `color: 'error.main'`    |
| 二次确认对话框     | 确认对话框组件           |
| 恢复机制           | 绿色恢复按钮，可撤销删除 |

### 使用示例

完整的删除与恢复交互流程：

```
1. 用户悬停在 Rule 列表项上
   ↓
   红色删除按钮淡入显示

2. 用户点击删除按钮
   ↓
   弹出删除确认对话框

3. 用户点击 "Delete"
   ↓
   Rule 状态变为 deleted
   - 透明度降低
   - 状态标签变为 "deleted"
   - 排序按钮隐藏
   - 绿色恢复按钮可用

4. 用户悬停在已删除的 Rule 上
   ↓
   绿色恢复按钮淡入显示

5. 用户点击恢复按钮
   ↓
   Rule 状态恢复为 modified 或 new
   - 恢复正常显示
   - 可继续编辑
```

---

## 按钮排序实现

### 排序按钮组件

```typescript
/**
 * 排序按钮组件
 */
function ReorderButtons({
  index,
  totalLength,
  onMoveUp,
  onMoveDown,
  disabled,
}: {
  index: number;
  totalLength: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  disabled: boolean;
}) {
  const { t } = useTranslation('kube-ovn-plugin');

  const isFirst = index === 0;
  const isLast = index === totalLength - 1;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', mr: 1 }}>
      <Box
        component="button"
        onClick={onMoveUp}
        disabled={disabled || isFirst}
        title={isFirst ? t('Already at top') : t('Move up')}
        sx={{
          p: 0.25,
          border: 'none',
          bgcolor: 'transparent',
          cursor: disabled || isFirst ? 'not-allowed' : 'pointer',
          opacity: disabled || isFirst ? 0.3 : 0.7,
          '&:hover': { opacity: disabled || isFirst ? 0.3 : 1 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z" />
        </svg>
      </Box>
      <Box
        component="button"
        onClick={onMoveDown}
        disabled={disabled || isLast}
        title={isLast ? t('Already at bottom') : t('Move down')}
        sx={{
          p: 0.25,
          border: 'none',
          bgcolor: 'transparent',
          cursor: disabled || isLast ? 'not-allowed' : 'pointer',
          opacity: disabled || isLast ? 0.3 : 0.7,
          '&:hover': { opacity: disabled || isLast ? 0.3 : 1 },
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z" />
        </svg>
      </Box>
    </Box>
  );
}
```

### RuleList 组件中的排序逻辑

```typescript
function RuleList({
  rules,
  selectedRuleIndex,
  onSelectRule,
  ruleActions,
  addRuleButton,
  handleNewRules,
  handleDeleteRule,
  handleReorder,
  isReadOnly,
}: {
  rules: any[];
  selectedRuleIndex: number | null;
  onSelectRule: (index: number) => void;
  ruleActions?: any[];
  addRuleButton?: any;
  handleNewRules?: (ruleList: any[]) => void;
  handleDeleteRule?: (index: number) => void;
  handleReorder?: (oldIndex: number, newIndex: number) => void;
  isReadOnly: () => boolean;
}) {
  const handleMoveUp = useCallback(
    (index: number) => {
      if (index > 0) {
        handleReorder?.(index, index - 1);
      }
    },
    [handleReorder]
  );

  const handleMoveDown = useCallback(
    (index: number) => {
      if (index < rules.length - 1) {
        handleReorder?.(index, index + 1);
      }
    },
    [handleReorder, rules.length]
  );

  // ... 渲染逻辑
}
```

### 主组件中的排序处理

```typescript
const handleReorder = useCallback(
  (oldIndex: number, newIndex: number) => {
    setRuleListData(prev => {
      const reordered = arrayMove(prev, oldIndex, newIndex);

      // 标记被移动的 Rule 为 modified（如果它不是 new 或 deleted 状态）
      const movedRule = reordered[newIndex];
      if (movedRule && movedRule.jsonData?.spec?.status === 'available') {
        movedRule.jsonData.spec.status = 'modified';
      }

      // 如果正在编辑被移动的 Rule，需要更新选中索引
      if (selectedRuleIndex === oldIndex) {
        setSelectedRuleIndex(newIndex);
      } else if (selectedRuleIndex === newIndex) {
        setSelectedRuleIndex(oldIndex);
      }

      // 调用外部排序回调（如果提供）
      props.onReorder?.(oldIndex, newIndex);

      return reordered;
    });
  },
  [selectedRuleIndex, props.onReorder]
);
```

### 按钮排序的优势

- **实现简单**：无需引入复杂的拖拽库
- **交互直观**：明确的按钮操作，易于理解
- **误操作风险低**：每次只能移动一个位置
- **移动端支持好**：触摸操作体验佳
- **性能影响小**：不涉及复杂的拖拽计算

---

## 限制与注意事项

### 1. 只支持两层嵌套

MultiLevelItemsDialog 只支持两层嵌套子对象,不支持更多层级。

### 2. 按钮排序交互

**重要**：按钮排序使用分离的交互设计：

- **排序按钮**（↑↓ 图标）：用于按钮排序
- **点击区域**（Rule 文本）：用于选中切换

这样设计的原因：

1. 避免排序和点击冲突
2. 提供更明确的交互反馈
3. 简单直观,符合用户习惯

### 3. 子对象复用 ItemsDialog

二级子对象管理完全复用 ItemsDialog,需要遵循 ItemsDialog 的接口规范。

### 4. 状态传播自动触发

子对象修改会自动触发父级 Rule 状态变更,不支持手动控制。

### 5. 统一保存机制

所有变更在点击保存时统一 patch,不支持中间保存。

### 6. 实时更新机制

组件使用动态 `key` 机制确保切换 Rule 和子对象数据变化时能实时更新:

**工作原理**:

- `ItemsDialog` 的 `key` 基于 `selectedRuleIndex` 和子对象数据状态动态生成
- 当切换 Rule 时,`selectedRuleIndex` 变化 → `key` 变化 → 组件重新创建
- 当添加/删除子对象时,子对象数据状态变化 → `key` 变化 → 组件重新创建

**重要提示**:

- 不要手动修改 `ItemsDialog` 的 `key` 属性
- 确保依赖项 `selectedRuleIndex` 和 `ruleListData` 正确传递
- 动态 `key` 机制不影响 `ItemsDialog` 的独立使用

---

## 常见问题

### 1. 如何使用 Rule 排序功能?

Rule 排序功能在非只读模式下**自动启用**，无需额外配置：

```tsx
<MultiLevelItemsDialog
  item={httpRouteItem}
  getRuleListData={getRuleListData}
  subObjectConfigs={subObjectConfigs}
  onSave={onSave}
  // 排序回调（可选）
  onReorder={(oldIndex, newIndex) => {
    console.log(`Rule ${oldIndex} moved to position ${newIndex}`);
  }}
/>
```

**特性**：

- 点击向上/向下按钮可以调整 Rule 顺序
- 排序时当前选中的 Rule 会跟随移动
- 只读模式下自动禁用排序
- 排序完成后会触发 `onReorder` 回调（如果提供）

### 2. 如何添加编辑操作?

通过 `actions` 属性自定义行操作按钮:

```tsx
actions={[
  {
    icon: 'mdi:pencil',
    label: 'Edit',
    onClick: (item) => editMatchPath(item),
  },
]}
```

### 3. 如何实现 Rule 复制?

在 `ruleActions` 中添加复制操作:

```tsx
ruleActions={[
  {
    icon: 'mdi:content-copy',
    label: 'Duplicate',
    onClick: (rule) => duplicateRule(rule),
  },
]}
```

### 4. 排序功能的技术实现

**实现原理**：

1. **使用排序按钮**：

   - `ReorderButtons`：排序按钮组件
   - `SortableRuleItem`：包含排序按钮的列表项组件

2. **排序流程**：

   ```
   用户点击向上按钮移动 Rule 2
       ↓
   RuleList 调用 handleMoveUp(2)
       ↓
   handleReorder(2, 1) 被调用
       ↓
   arrayMove 调整数组顺序
       ↓
   标记被移动的 Rule 为 modified
       ↓
   更新 selectedRuleIndex（如果被移动的 Rule 被选中）
       ↓
   调用 onReorder 回调（可选）
       ↓
   UI 重新渲染，显示新顺序
   ```

3. **关键组件**：

   **ReorderButtons**（排序按钮）：

   ```tsx
   function ReorderButtons({ index, totalLength, onMoveUp, onMoveDown, disabled }) {
     const isFirst = index === 0;
     const isLast = index === totalLength - 1;

     return (
       <Box>
         <button onClick={onMoveUp} disabled={disabled || isFirst}>
           <svg>向上箭头</svg>
         </button>
         <button onClick={onMoveDown} disabled={disabled || isLast}>
           <svg>向下箭头</svg>
         </button>
       </Box>
     );
   }
   ```

   **SortableRuleItem**（列表项）：

   ```tsx
   function SortableRuleItem({ ... }) {
     return (
       <Box>
         {!isReadOnly() && (
           <ReorderButtons
             index={index}
             totalLength={totalLength}
             onMoveUp={() => onMoveUp?.(index)}
             onMoveDown={() => onMoveDown?.(index)}
             disabled={isReadOnly()}
           />
         )}
         <Box onClick={() => onSelectRule(index)}>
           <Typography>Rule {index + 1}</Typography>
         </Box>
       </Box>
     );
   }
   ```

4. **排序回调**：

   ```tsx
   const handleReorder = useCallback(
     (oldIndex: number, newIndex: number) => {
       setRuleListData(prev => {
         const reordered = arrayMove(prev, oldIndex, newIndex);

         // 标记被移动的 Rule 为 modified
         const movedRule = reordered[newIndex];
         if (movedRule && movedRule.jsonData?.spec?.status === 'available') {
           movedRule.jsonData.spec.status = 'modified';
         }

         // 更新选中索引
         if (selectedRuleIndex === oldIndex) {
           setSelectedRuleIndex(newIndex);
         } else if (selectedRuleIndex === newIndex) {
           setSelectedRuleIndex(oldIndex);
         }

         // 触发外部回调
         props.onReorder?.(oldIndex, newIndex);

         return reordered;
       });
     },
     [selectedRuleIndex, props.onReorder]
   );
   ```

---

## 总结

`MultiLevelItemsDialog` 通过以下设计实现了两层嵌套子对象的高效管理:

1. **双层架构**: Rule + 子对象,层次清晰
2. **状态传播**: 子对象修改自动触发父级 Rule 状态变更
3. **统一保存**: 所有变更延迟到保存时统一 patch
4. **UI 分离**: 左侧 Rule 列表,右侧 Tab 切换
5. **组件复用**: 复用 ItemsDialog 管理二级子对象
6. **按钮排序**: 使用按钮实现 Rule 排序,非只读模式下自动启用
7. **防误删除**: 悬停显示删除按钮 + 二次确认 + 恢复机制

这种设计既简化了多层嵌套子对象的管理,又保持了代码的可维护性和扩展性。

---

## 相关文档

- `MultiLevelItemsDialogButtonSort.md` - 按钮排序功能详细说明
- `MultiLevelItemsDialogUsage.md` - 组件使用示例
- `ItemsDialogDesign.md` - ItemsDialog 组件设计文档
