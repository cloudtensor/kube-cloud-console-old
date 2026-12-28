# 测试问题修复记录

## 已修复的测试代码问题

### FieldFactory.test.tsx

1. **问题**: `@testing-library/jest-dom` 在 vitest 环境下需要使用专门的 vitest 入口

   - **修复**: 将 `import '@testing-library/jest-dom'` 改为 `import '@testing-library/jest-dom/vitest'`
   - **文件**: `src/components/common/Form/__tests__/FieldFactory.test.tsx:1`

2. **问题**: vitest 需要显式导入测试函数 (describe, it, expect)

   - **修复**: 添加 `import { describe, expect, it } from 'vitest'`
   - **文件**: `src/components/common/Form/__tests__/FieldFactory.test.tsx:3`

3. **问题**: `required: true` 时 label 显示为 `测试字段 *` 而非 `测试字段`
   - **修复**: 更新测试断言为 `expect(screen.getByLabelText('测试字段 *')).toBeInTheDocument()`
   - **文件**: `src/components/common/Form/__tests__/FieldFactory.test.tsx:308`

### JsonInputForm.test.tsx

1. **问题**: `@testing-library/jest-dom` 在 vitest 环境下需要使用专门的 vitest 入口

   - **修复**: 将 `import '@testing-library/jest-dom'` 改为 `import '@testing-library/jest-dom/vitest'`
   - **文件**: `src/components/common/Form/__tests__/JsonInputForm.test.tsx:3`

2. **问题**: vitest 需要显式导入测试函数 (describe, it, expect, vi)

   - **修复**: 添加 `import { describe, expect, it, vi } from 'vitest'`
   - **文件**: `src/components/common/Form/__tests__/JsonInputForm.test.tsx:4`

3. **问题**: `jest.fn()` 需要替换为 `vi.fn()`

   - **修复**: 将所有 `jest.fn()` 替换为 `vi.fn()`
   - **文件**: 多处

4. **问题**: `应根据dynamicDisabled动态禁用字段` 测试使用了 `await` 但函数未标记为 `async`
   - **修复**: 将 `it('应根据dynamicDisabled动态禁用字段', () =>` 改为 `it('应根据dynamicDisabled动态禁用字段', async () =>`
   - **文件**: `src/components/common/Form/__tests__/JsonInputForm.test.tsx:267`

### MultiRowForm.test.tsx

1. **问题**: `@testing-library/jest-dom` 在 vitest 环境下需要使用专门的 vitest 入口

   - **修复**: 将 `import '@testing-library/jest-dom'` 改为 `import '@testing-library/jest-dom/vitest'`
   - **文件**: `src/components/common/Form/__tests__/MultiRowForm.test.tsx:3`

2. **问题**: vitest 需要显式导入测试函数 (describe, it, expect, vi)

   - **修复**: 添加 `import { describe, expect, it, vi } from 'vitest'`
   - **文件**: `src/components/common/Form/__tests__/MultiRowForm.test.tsx:4`

3. **问题**: `jest.fn()` 需要替换为 `vi.fn()`
   - **修复**: 将所有 `jest.fn()` 替换为 `vi.fn()`
   - **文件**: 多处 (行 55, 172, 185, 198, 285, 318, 349, 472, 484)

### RowRenderer.test.tsx

1. **问题**: `@testing-library/jest-dom` 在 vitest 环境下需要使用专门的 vitest 入口

   - **修复**: 将 `import '@testing-library/jest-dom'` 改为 `import '@testing-library/jest-dom/vitest'`
   - **文件**: `src/components/common/Form/__tests__/RowRenderer.test.tsx:3`

2. **问题**: vitest 需要显式导入测试函数 (describe, it, expect, vi, beforeEach)

   - **修复**: 添加 `import { beforeEach, describe, expect, it, vi } from 'vitest'`
   - **文件**: `src/components/common/Form/__tests__/RowRenderer.test.tsx:4`

3. **问题**: `jest.fn()` 需要替换为 `vi.fn()`

   - **修复**: 将所有 `jest.fn()` 替换为 `vi.fn()`
   - **文件**: 多处 (行 25-27, 154, 164, 193, 202)

4. **问题**: `jest.clearAllMocks()` 需要替换为 `vi.clearAllMocks()`
   - **修复**: 将 `jest.clearAllMocks()` 替换为 `vi.clearAllMocks()`
   - **文件**: `src/components/common/Form/__tests__/RowRenderer.test.tsx:43`

### SelectFields.test.tsx

1. **问题**: `@testing-library/jest-dom` 在 vitest 环境下需要使用专门的 vitest 入口

   - **修复**: 将 `import '@testing-library/jest-dom'` 改为 `import '@testing-library/jest-dom/vitest'`
   - **文件**: `src/components/common/Form/__tests__/SelectFields.test.tsx:3`

2. **问题**: vitest 需要显式导入测试函数 (describe, it, expect, vi)

   - **修复**: 添加 `import { describe, expect, it, vi } from 'vitest'`
   - **文件**: `src/components/common/Form/__tests__/SelectFields.test.tsx:4`

3. **问题**: `jest.fn()` 需要替换为 `vi.fn()`
   - **修复**: 将所有 `jest.fn()` 替换为 `vi.fn()`
   - **文件**: 多处 (行 143, 193, 288, 315, 379, 404, 453, 481, 503, 528, 554)

### setupTests.ts

1. **问题**: setupTests.ts 使用 jest 语法，需要转换为 vitest
   - **修复**:
     - 将 `import '@testing-library/jest-dom'` 改为 `import '@testing-library/jest-dom/vitest'`
     - 添加 `import { vi } from 'vitest'`
     - 将 `jest.mock` 改为 `vi.mock`
     - 将 `jest.fn()` 改为 `vi.fn()`
   - **文件**: `src/components/common/Form/__tests__/setupTests.ts`

---

## 业务代码问题 (待修复)

### 1. MultiRowForm.test.tsx - 文本国际化问题

**测试**: `应渲染默认行`, `应渲染initialRows` 等多个测试

- **文件**: `src/components/common/Form/__tests__/MultiRowForm.test.tsx` 多处
- **问题**: 测试使用 `/Row 1/i` 等正则匹配，但实际渲染的文本是通过 i18n 翻译的
- **错误**: `Unable to find an element with the text: /Row 1/i`
- **业务代码位置**: `src/components/common/Form/components/MultiRowForm.tsx:141`
- **实际渲染**: `{t('Row {{index}}', { index: index + 1 })}` 返回的是翻译后的文本
- **修复建议**: 测试应匹配实际渲染的文本，如 `第 1 行` 或调整 mock 的翻译函数

---

### 2. MultiRowForm.test.tsx - 按钮文本国际化问题

**测试**: `应渲染添加按钮`, `应渲染确认按钮当提供onConfirm`

- **文件**: `src/components/common/Form/__tests__/MultiRowForm.test.tsx:46,57`
- **问题**: 测试使用 `/Add Row/i` 和 `/Confirm/i`，但实际文本通过 i18n 翻译
- **错误**: `Unable to find an element with the text: /Add Row/i`
- **业务代码位置**: `src/components/common/Form/components/MultiRowForm.tsx:189,195`
- **实际渲染**: `{behavior.addButtonText || t('Add Row')}` 返回翻译后的文本

---

### 3. MultiRowForm.test.tsx - BooleanField 标签名问题

**测试**: `应渲染所有字段`, `应更新布尔字段值` 等

- **文件**: `src/components/common/Form/__tests__/MultiRowForm.test.tsx` 多处
- **问题**: 测试使用 `screen.getByLabelText('名称')` 等无法找到元素
- **错误**: `Unable to find a label with the text of: 名称`
- **业务代码位置**: BooleanField 组件的 label 关联方式

---

### 4. MultiRowForm.test.tsx - 验证错误消息问题

**测试**: `应显示必填字段错误`

- **文件**: `src/components/common/Form/__tests__/MultiRowForm.test.tsx:167`
- **问题**: 测试期望 `/This field is required/i`，但实际错误消息可能是中文
- **错误**: `Unable to find an element with the text: /This field is required/i`
- **修复建议**: 更新测试匹配实际的错误消息文本

---

### 5. MultiRowForm.test.tsx - Select 选项文本格式问题

**测试**: `应渲染静态Select选项`, `应初始化Select默认值`

- **文件**: `src/components/common/Form/__tests__/MultiRowForm.test.tsx:448,466`
- **问题**: 测试期望 `opt1 (选项1)` 格式，但实际渲染格式可能不同
- **错误**: `Unable to find an element with the text: opt1 (选项1)`

---

### 6. RowRenderer.test.tsx - BooleanField 标签名问题

**测试**: `应渲染所有字段`, `应显示字段值`, `应调用onChange当字段值变化` 等

- **文件**: `src/components/common/Form/__tests__/RowRenderer.test.tsx` 多处
- **问题**: 测试使用 `screen.getByLabelText('名称')` 无法找到元素
- **错误**: `Unable to find a label with the text of: 名称`
- **业务代码位置**: BooleanField 组件的 label 关联方式

---

### 7. RowRenderer.test.tsx - BooleanField 类型转换测试

**测试**: `应转换boolean类型字段`

- **文件**: `src/components/common/Form/__tests__/RowRenderer.test.tsx:112`
- **问题**: BooleanField 的 Select 交互方式与测试期望不符
- **错误**: 无法找到 'False' 文本或点击不生效

---

### 8. RowRenderer.test.tsx - Select 选项文本格式问题

**测试**: `应渲染静态Select选项`

- **文件**: `src/components/common/Form/__tests__/RowRenderer.test.tsx:246`
- **问题**: 测试期望 `opt1 (选项1)` 格式，但实际渲染格式不同
- **错误**: `Unable to find an element with the text: opt1 (选项1)`

---

### 9. RowRenderer.test.tsx - hidden 字段问题

**测试**: `应隐藏hidden为true的字段`

- **文件**: `src/components/common/Form/__tests__/RowRenderer.test.tsx:362`
- **问题**: 测试期望 hidden 字段不在文档中，但实际可能仍然渲染
- **错误**: `expected null, found element`

---

### 10. RowRenderer.test.tsx - 动态功能测试

**测试**: `应动态禁用字段`, `应显示动态帮助文本`

- **文件**: `src/components/common/Form/__tests__/RowRenderer.test.tsx:158,197`
- **问题**: 动态禁用和动态帮助文本功能测试失败
- **业务代码位置**: RowRenderer 组件的动态功能实现

---

### 11. JsonInputForm.test.tsx - fields 未定义时崩溃

**测试**: `应不传入fields时正常渲染`

- **文件**: `src/components/common/Form/__tests__/JsonInputForm.test.tsx:31`
- **问题**: `useForm` hook 在 `fields` 为 `undefined` 时调用 `fields.forEach` 导致崩溃
- **错误**: `TypeError: Cannot read properties of undefined (reading 'forEach')`
- **业务代码位置**: `src/components/common/Form/hooks/useForm.ts:67`
- **修复建议**: 在 `useForm` 中添加 `fields` 的默认值或空值检查

---

### 12. JsonInputForm.test.tsx - hidden 字段未被隐藏

**测试**: `应隐藏hidden为true的字段`

- **文件**: `src/components/common/Form/__tests__/JsonInputForm.test.tsx:43`
- **问题**: `hidden: true` 的字段仍然渲染在页面上
- **错误**: `expected document not to contain element, found <label>名称</label>`
- **业务代码位置**: `src/components/common/Form/components/JsonInputForm.tsx:72`
- **修复建议**: 检查 Grid 的 `hidden` 属性是否正确应用，或改用条件渲染

---

### 13. JsonInputForm.test.tsx - BooleanField 标签名问题

**测试**: 多个测试无法找到 label

- **文件**: `src/components/common/Form/__tests__/JsonInputForm.test.tsx` 多处
- **问题**: 测试使用 `screen.getByLabelText('名称')` 找不到元素，因为 label 和 input 的关联方式不符合预期
- **错误**: `TestingLibraryElementError: Unable to find a label with the text of: 名称`
- **可能原因**:
  1. BooleanField 使用 `<InputLabel>` 作为 label，不是标准的 `<label>` 元素
  2. `htmlFor` 属性指向 `select-${field.id}`，但实际的 select id 可能不匹配
- **业务代码位置**: `src/components/common/Form/fields/BooleanField.tsx:28-51`

---

### 14. JsonInputForm.test.tsx - BooleanField tagName 问题

**测试**: `应渲染boolean类型字段`

- **文件**: `src/components/common/Form/__tests__/JsonInputForm.test.tsx:76`
- **问题**: 测试期望 tagName 为 `DIV`，但实际是 `SELECT`
- **错误**: `expected 'SELECT' to be 'DIV'`
- **业务代码位置**: `src/components/common/Form/fields/BooleanField.tsx:42`
- **说明**: BooleanField 使用 MUI 的 `<Select native>` 渲染原生 select 元素
- **修复建议**: 更新测试断言为 `expect(select.tagName).toBe('SELECT')`

---

### 15. JsonInputForm.test.tsx - JSON 预览问题

**测试**: `应在showPreview为true时显示预览`

- **文件**: `src/components/common/Form/__tests__/JsonInputForm.test.tsx:162`
- **问题**: 无法找到 `{` 文本
- **错误**: `TestingLibraryElementError: Unable to find an element with the text: {`
- **业务代码位置**: `src/components/common/Form/components/JsonPreview.tsx` 或 JsonInputForm 的预览渲染逻辑

---

### 16. SelectFields.test.tsx - disabled 状态检测问题

**测试**: `应支持disabled属性`

- **文件**: `src/components/common/Form/__tests__/SelectFields.test.tsx:586`
- **问题**: 测试期望 select 元素有 `Mui-disabled` class，但实际渲染的是 input 元素
- **错误**: `expect(select).toHaveClass('Mui-disabled')` 失败
- **实际**: 元素有 class `MuiSelect-nativeInput css-yf8vq0-MuiSelect-nativeInput`
- **业务代码位置**: SelectField 组件的 disabled 状态处理

**测试**: `应通过互斥关系禁用select`

- **文件**: `src/components/common/Form/__tests__/SelectFields.test.tsx:611`
- **问题**: 同上，disabled 状态检测方式与实际渲染不符

**测试**: `应通过dynamicDisabled动态禁用select`

- **文件**: `src/components/common/Form/__tests__/SelectFields.test.tsx:629`
- **问题**: 同上，disabled 状态检测方式与实际渲染不符

---

### 17. SelectFields.test.tsx - 选项点击问题

**测试**: `应支持多选功能`

- **文件**: `src/components/common/Form/__tests__/SelectFields.test.tsx:561`
- **问题**: 无法找到 'RollingUpdate (滚动更新)' 文本
- **错误**: `TestingLibraryElementError: Unable to find an element with the text: RollingUpdate (滚动更新)`
- **可能原因**: 选项文本格式与测试期望不符，或下拉菜单渲染方式不同

---

### 18. useFormValidation.test.ts - IPv4 验证问题

**测试**: `应验证IPv4地址格式`

- **文件**: `src/components/common/Form/__tests__/useFormValidation.test.ts:180`
- **问题**: IPv4 验证正则表达式不检查数值范围，`256.1.1.1` 被错误地认为是有效的
- **错误**: `expected null to be truthy`
- **业务代码位置**: `src/components/common/Form/hooks/useForm.ts` 或 `validationRules`

**测试**: `应验证IPv4 CIDR格式`

- **文件**: `src/components/common/Form/__tests__/useFormValidation.test.ts:191`
- **问题**: IPv4 CIDR 验证正则表达式不检查数值范围，`192.168.1.0/33` 被错误地认为是有效的
- **错误**: `expected null to be truthy`
- **业务代码位置**: 同上

---

### 19. useMultiRowForm.test.ts - 初始值问题

**测试**: `应使用默认行初始化`

- **文件**: `src/components/common/Form/__tests__/useMultiRowForm.test.ts:17`
- **问题**: 新行的字段初始值为 `undefined` 而非预期的默认值 `''`
- **错误**: `expected undefined to be ''`
- **业务代码位置**: `src/components/common/Form/hooks/useMultiRowForm.ts`
- **预期行为**: 新行应该用默认值初始化各字段

---

### 20. 其他测试文件中的 Jest 相关问题

以下测试文件仍使用 `jest.fn()` 和 `jest.mock()`，需要替换为 vitest 语法:

- `useMultiRowForm.test.ts` - 多处使用 `jest.fn()`

---

## 修复建议优先级

1. **高优先级** - 业务逻辑问题:

   - useForm 处理 fields 为 undefined 的情况
   - IPv4/IP CIDR 验证逻辑
   - useMultiRowForm 初始值设置
   - hidden 字段隐藏功能

2. **中优先级** - 测试方式调整:

   - BooleanField tagName 断言更新
   - SelectField disabled 状态检测方式
   - 多选选项文本匹配
   - JSON 预览文本匹配
   - MultiRowForm 国际化文本匹配

3. **低优先级** - 测试框架迁移:
   - 其他测试文件的 jest -> vitest 迁移

---

## 测试结果统计

| 测试文件                  | 通过 | 失败 | 说明          |
| ------------------------- | ---- | ---- | ------------- |
| FieldFactory.test.tsx     | 30   | 0    | 全部通过 ✓    |
| JsonInputForm.test.tsx    | 16   | 17   | 业务代码问题  |
| MultiRowForm.test.tsx     | 8    | 28   | 业务代码问题  |
| RowRenderer.test.tsx      | 19   | 12   | 业务代码问题  |
| SelectFields.test.tsx     | 7    | 18   | 业务代码问题  |
| useFormValidation.test.ts | 40   | 2    | IPv4 验证问题 |
| useMultiRowForm.test.ts   | 17   | 1    | 初始值问题    |
| validationRules.test.ts   | 44   | 0    | 全部通过 ✓    |
| useJsonAssembly.test.ts   | 35   | 0    | 全部通过 ✓    |
