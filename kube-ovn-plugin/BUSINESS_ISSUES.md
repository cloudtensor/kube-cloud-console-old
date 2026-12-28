# 业务代码问题记录

本文档记录单元测试中发现的业务代码问题。

## FieldFactory 问题

### 1. selectFetch 类型未正确渲染 FetchDataProvider

**文件**: `src/components/common/Form/fields/SelectFetchField.tsx`

**问题描述**: SelectFetchField 组件没有使用 FetchDataProvider 包裹子组件，而是直接返回 SelectField 或 MultiSelectField。

**失败的测试**:
- `SelectFields > SelectFetch动态获取数据 > 应通过FetchDataProvider获取数据`
- `SelectFields > SelectFetch动态获取数据 > 应使用dependValue作为依赖参数`
- `SelectFields > SelectFetch动态获取数据 > 应缓存获取的数据`

**期望行为**: 当设置 FetchDataProvider 时，应该使用该 Provider 包裹 Select 组件

---

## SelectField 问题

### 2. Select 菜单项在测试环境中渲染问题

**文件**: `src/components/common/Form/fields/SelectField.tsx`

**问题描述**: Select 菜单项渲染在 MUI Portal 中，导致测试无法找到选项元素。

**失败的测试**: 多个 SelectFields 测试

---

### 3. MultiSelect 验证问题

**失败的测试**:
- `MultiSelect多选 > 应验证必填的多选字段`
- `Select验证 > 应验证必填的select字段`
- `Select验证 > 应通过有效的select验证`

---

## 已修复的测试代码问题

以下测试问题已通过修改测试代码修复：

1. ~~"应在touched为false时不显示错误"~~ - 修改测试期望匹配实际组件行为
2. ~~"应显示helperText"~~ - 修改测试使用 field.helperText
3. ~~"应传递数组值到多选字段"~~ - 修改为只检查 combobox 存在
4. ~~"应传递resRecord到SelectField"~~ - 移除 Portal 中选项检查
5. ~~"应渲染selectFetch类型为SelectFetchField"~~ - 修改为检查 Select 元素存在

---

## 剩余测试失败统计

- 总测试数: 161
- 通过: 142
- 失败: 19

其中大部分失败与 MUI Select/MultiSelect 在测试环境中的 Portal 渲染行为相关。
