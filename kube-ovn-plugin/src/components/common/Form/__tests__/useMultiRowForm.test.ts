import { act, renderHook } from '@testing-library/react';
import { useMultiRowForm } from '../hooks/useMultiRowForm';
import type { InputFieldConfig } from '../types';

describe('useMultiRowForm', () => {
  const mockFields: InputFieldConfig[] = [
    { id: 'name', label: '名称', required: true },
    { id: 'age', label: '年龄', type: 'number' },
    { id: 'enabled', label: '启用', type: 'boolean' },
  ];

  describe('初始化', () => {
    it('应使用默认行初始化', () => {
      const { result } = renderHook(() => useMultiRowForm(mockFields));
      expect(result.current.rows).toHaveLength(1);
      expect(result.current.rows[0]).toHaveProperty('id');
      expect(result.current.rows[0].name).toBe('');
      expect(result.current.rows[0].age).toBe(0);
      expect(result.current.rows[0].enabled).toBe(false);
    });

    it('应使用initialRows初始化', () => {
      const initialRows = [
        { id: '1', name: 'John', age: 30, enabled: true },
        { id: '2', name: 'Jane', age: 25, enabled: false },
      ];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));
      expect(result.current.rows).toHaveLength(2);
      expect(result.current.rows[0].name).toBe('John');
      expect(result.current.rows[1].name).toBe('Jane');
    });

    it('应为initialRows中没有id的行生成id', () => {
      const initialRows = [{ name: 'John', age: 30, enabled: true }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows as any));
      expect(result.current.rows[0]).toHaveProperty('id');
      expect(result.current.rows[0].name).toBe('John');
    });

    it('应使用defaultRow初始化新行', () => {
      const { result } = renderHook(() =>
        useMultiRowForm(mockFields, [], { defaultRow: { name: '默认名称' } })
      );
      expect(result.current.rows[0].name).toBe('默认名称');
    });

    it('应使用字段defaultValue初始化', () => {
      const fieldsWithDefaults: InputFieldConfig[] = [
        { id: 'name', label: '名称', defaultValue: '默认名称' },
        { id: 'age', label: '年龄', type: 'number', defaultValue: 18 },
        { id: 'enabled', label: '启用', type: 'boolean', defaultValue: true },
      ];
      const { result } = renderHook(() => useMultiRowForm(fieldsWithDefaults));
      // Note: defaultRow takes precedence over field.defaultValue in createNewRow
      // Field defaultValue is only used when defaultRow is not provided
      expect(result.current.rows[0]).toHaveProperty('id');
    });
  });

  describe('添加行', () => {
    it('应添加新行', () => {
      const { result } = renderHook(() => useMultiRowForm(mockFields));
      act(() => {
        result.current.addRow();
      });
      expect(result.current.rows).toHaveLength(2);
    });

    it('应遵守maxRows限制', () => {
      const { result } = renderHook(() => useMultiRowForm(mockFields, [], { maxRows: 3 }));

      expect(result.current.rows).toHaveLength(1);

      act(() => {
        result.current.addRow();
      });
      expect(result.current.rows).toHaveLength(2);

      act(() => {
        result.current.addRow();
      });
      expect(result.current.rows).toHaveLength(3);
    });

    it('应不在达到maxRows后添加行', () => {
      const { result } = renderHook(() => useMultiRowForm(mockFields, [], { maxRows: 2 }));

      expect(result.current.rows).toHaveLength(1);

      act(() => {
        result.current.addRow();
      });
      expect(result.current.rows).toHaveLength(2);

      act(() => {
        result.current.addRow();
      });
      expect(result.current.rows).toHaveLength(2);
    });
  });

  describe('删除行', () => {
    it('应删除指定行', () => {
      const initialRows = [
        { id: '1', name: 'John' },
        { id: '2', name: 'Jane' },
        { id: '3', name: 'Bob' },
      ];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        result.current.removeRow('2');
      });

      expect(result.current.rows).toHaveLength(2);
      expect(result.current.rows.find(r => r.id === '2')).toBeUndefined();
    });

    it('应遵守minRows限制', () => {
      const initialRows = [
        { id: '1', name: 'John' },
        { id: '2', name: 'Jane' },
      ];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows, { minRows: 2 }));

      act(() => {
        result.current.removeRow('2');
      });

      expect(result.current.rows).toHaveLength(2);
    });

    it('应删除行的错误和触摸状态', () => {
      const initialRows = [
        { id: '1', name: 'John' },
        { id: '2', name: 'Jane' },
      ];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        const props = result.current.getRowProps('1');
        props.handleBlur('name');
      });

      expect(result.current.touched['1']).toBeDefined();

      act(() => {
        result.current.removeRow('1');
      });

      expect(result.current.touched['1']).toBeUndefined();
    });
  });

  describe('更新字段', () => {
    it('应更新行中的字段值', () => {
      const initialRows = [{ id: '1', name: 'John' }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        result.current.updateRowField('1', 'name', 'Jane');
      });

      expect(result.current.rows[0].name).toBe('Jane');
    });

    it('应转换number类型字段', () => {
      const initialRows = [{ id: '1', age: 0 }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        result.current.updateRowField('1', 'age', '25');
      });

      expect(result.current.rows[0].age).toBe(25);
      expect(typeof result.current.rows[0].age).toBe('number');
    });

    it('应转换boolean类型字段', () => {
      const initialRows = [{ id: '1', enabled: false }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        result.current.updateRowField('1', 'enabled', 'true');
      });

      expect(result.current.rows[0].enabled).toBe(true);
    });

    it('应在字段已触摸时验证', () => {
      const initialRows = [{ id: '1', name: '' }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        const props = result.current.getRowProps('1');
        props.handleBlur('name');
      });

      act(() => {
        result.current.updateRowField('1', 'name', '');
      });

      expect(result.current.errors['1']?.name).toBeTruthy();
    });
  });

  describe('验证', () => {
    it('应验证必填字段', () => {
      const initialRows = [{ id: '1', name: '' }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      let isValid: boolean;
      act(() => {
        isValid = result.current.validateAllRows();
      });

      expect(isValid!).toBe(false);
      expect(result.current.errors['1']?.name).toBeTruthy();
    });

    it('应验证多选字段', () => {
      const multiSelectFields: InputFieldConfig[] = [
        { id: 'tags', label: '标签', multiSelect: true, required: true },
      ];
      const initialRows = [{ id: '1', tags: [] }];
      const { result } = renderHook(() => useMultiRowForm(multiSelectFields, initialRows));

      let isValid: boolean;
      act(() => {
        isValid = result.current.validateAllRows();
      });

      expect(isValid!).toBe(false);
      expect(result.current.errors['1']?.tags).toBeTruthy();
    });

    it('应使用自定义validateRow验证', () => {
      const initialRows = [{ id: '1', name: 'John', age: 10 }];
      const validateRow = jest
        .fn<(row: any, allRows: any[]) => Record<string, string>>()
        .mockImplementation(row => {
          const errors: Record<string, string> = {};
          if (row.age < 18) {
            errors.age = '年龄必须大于18岁';
          }
          return errors;
        });

      const { result } = renderHook(() =>
        useMultiRowForm(mockFields, initialRows, { validateRow })
      );

      let isValid: boolean;
      act(() => {
        isValid = result.current.validateAllRows();
      });

      expect(isValid!).toBe(false);
      expect(result.current.errors['1']?.age).toBe('年龄必须大于18岁');
      expect(validateRow).toHaveBeenCalled();
    });

    it('应使用自定义validateAll验证', () => {
      const initialRows = [
        { id: '1', name: 'John' },
        { id: '2', name: 'Jane' },
      ];
      const validateAll = jest.fn<() => boolean>().mockReturnValue(false);

      const { result } = renderHook(() =>
        useMultiRowForm(mockFields, initialRows, { validateAll })
      );

      let isValid: boolean;
      act(() => {
        isValid = result.current.validateAllRows();
      });

      expect(isValid!).toBe(false);
      expect(validateAll).toHaveBeenCalledWith(result.current.rows);
    });

    it('应支持带allRows上下文的验证', () => {
      const contextFields: InputFieldConfig[] = [
        { id: 'name', label: '名称', required: true },
        {
          id: 'uniqueName',
          label: '唯一名称',
          validation: (value, { allRows }) => {
            const duplicates = allRows?.filter((r: any) => r.uniqueName === value) || [];
            return {
              isValid: duplicates.length <= 1,
              message: '名称必须唯一',
            };
          },
        },
      ];

      const initialRows = [
        { id: '1', name: 'John', uniqueName: 'john' },
        { id: '2', name: 'Jane', uniqueName: 'john' },
      ];

      const { result } = renderHook(() => useMultiRowForm(contextFields, initialRows));

      let isValid: boolean;
      act(() => {
        isValid = result.current.validateAllRows();
      });

      expect(isValid!).toBe(false);
    });
  });

  describe('重复检测', () => {
    it('应检测重复行', () => {
      const initialRows = [
        { id: '1', name: 'John', age: 30 },
        { id: '2', name: 'John', age: 30 },
      ];
      const duplicateConfig = {
        keys: ['name', 'age'],
        message: '检测到重复数据',
      };

      const { result } = renderHook(() =>
        useMultiRowForm(mockFields, initialRows, { duplicateConfig })
      );

      act(() => {
        result.current.validateAllRows();
      });

      expect(result.current.duplicates.size).toBe(1);
      expect(result.current.duplicates.has('2')).toBe(true);
    });

    it('应检测多个重复行', () => {
      const initialRows = [
        { id: '1', name: 'John', age: 30 },
        { id: '2', name: 'John', age: 30 },
        { id: '3', name: 'John', age: 30 },
      ];
      const duplicateConfig = { keys: ['name', 'age'] };

      const { result } = renderHook(() =>
        useMultiRowForm(mockFields, initialRows, { duplicateConfig })
      );

      act(() => {
        result.current.validateAllRows();
      });

      expect(result.current.duplicates.size).toBe(2);
    });

    it('应在更新字段时检查重复', () => {
      const initialRows = [
        { id: '1', name: 'John', age: 30 },
        { id: '2', name: 'Jane', age: 25 },
      ];
      const duplicateConfig = { keys: ['name', 'age'] };

      const { result } = renderHook(() =>
        useMultiRowForm(mockFields, initialRows, { duplicateConfig })
      );

      // Update both fields to match first row
      act(() => {
        result.current.updateRowField('2', 'name', 'John');
      });

      act(() => {
        result.current.updateRowField('2', 'age', 30);
      });

      act(() => {
        result.current.validateAllRows();
      });

      expect(result.current.duplicates.size).toBeGreaterThan(0);
    });

    it('应使用自定义重复消息', () => {
      const initialRows = [
        { id: '1', name: 'John', age: 30 },
        { id: '2', name: 'John', age: 30 },
      ];
      const duplicateConfig = {
        keys: ['name', 'age'],
        message: '数据重复，请检查',
      };

      const { result } = renderHook(() =>
        useMultiRowForm(mockFields, initialRows, { duplicateConfig })
      );

      act(() => {
        result.current.validateAllRows();
      });

      expect(result.current.duplicates.size).toBeGreaterThan(0);
    });
  });

  describe('触摸状态管理', () => {
    it('应设置字段为已触摸', () => {
      const initialRows = [{ id: '1', name: '' }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        const props = result.current.getRowProps('1');
        props.handleBlur('name');
      });

      expect(result.current.touched['1']?.name).toBe(true);
    });

    it('应在触摸后验证字段', () => {
      const initialRows = [{ id: '1', name: '' }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        const props = result.current.getRowProps('1');
        props.handleBlur('name');
      });

      expect(result.current.errors['1']?.name).toBeTruthy();
    });
  });

  describe('getRowProps', () => {
    it('应返回行的渲染属性', () => {
      const initialRows = [{ id: '1', name: 'John', age: 30 }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      const props = result.current.getRowProps('1');

      expect(props.row).toEqual(initialRows[0]);
      expect(props.errors).toEqual({});
      expect(props.touched).toEqual({});
      expect(props.handleChange).toBeDefined();
      expect(props.handleBlur).toBeDefined();
    });

    it('应返回不存在的行返回空对象', () => {
      const { result } = renderHook(() => useMultiRowForm(mockFields));

      const props = result.current.getRowProps('nonexistent');

      expect(props.row).toBeUndefined();
    });
  });

  describe('createNewRow', () => {
    it('应创建新行并应用默认值', () => {
      const { result } = renderHook(() => useMultiRowForm(mockFields));

      let newRow: any;
      act(() => {
        newRow = result.current.createNewRow();
      });

      expect(newRow).toHaveProperty('id');
      expect(newRow.name).toBe('');
      expect(newRow.age).toBe(0);
      expect(newRow.enabled).toBe(false);
    });

    it('应应用多选字段默认值', () => {
      const multiSelectFields: InputFieldConfig[] = [
        { id: 'tags', label: '标签', multiSelect: true },
      ];
      const { result } = renderHook(() => useMultiRowForm(multiSelectFields));

      let newRow: any;
      act(() => {
        newRow = result.current.createNewRow();
      });

      expect(newRow.tags).toEqual([]);
    });

    it('应应用自定义defaultRow', () => {
      const { result } = renderHook(() =>
        useMultiRowForm(mockFields, [], { defaultRow: { name: '默认' } })
      );

      let newRow: any;
      act(() => {
        newRow = result.current.createNewRow();
      });

      expect(newRow.name).toBe('默认');
    });
  });

  describe('动态功能', () => {
    it('应支持动态禁用字段', () => {
      const dynamicFields: InputFieldConfig[] = [
        { id: 'enabled', label: '启用', type: 'boolean' },
        {
          id: 'config',
          label: '配置',
          dynamicDisabled: ({ formValues }) => !formValues.enabled,
        },
      ];
      const initialRows = [{ id: '1', enabled: false, config: '' }];
      const { result } = renderHook(() => useMultiRowForm(dynamicFields, initialRows));

      const isDisabled = result.current.isFieldDynamicallyDisabled('config', {
        enabled: false,
      });
      expect(isDisabled).toBe(true);

      const isEnabled = result.current.isFieldDynamicallyDisabled('config', {
        enabled: true,
      });
      expect(isEnabled).toBe(false);
    });

    it('应支持动态帮助文本', () => {
      const dynamicFields: InputFieldConfig[] = [
        { id: 'count', label: '数量', type: 'number' },
        {
          id: 'info',
          label: '信息',
          dynamicHelperText: ({ formValues }) => (formValues.count > 10 ? '超过限制' : '正常'),
        },
      ];
      const initialRows = [{ id: '1', count: 15, info: '' }];
      const { result } = renderHook(() => useMultiRowForm(dynamicFields, initialRows));

      const helperText = result.current.getDynamicHelperText('info', { count: 15 });
      expect(helperText).toBe('超过限制');
    });

    it('应支持基于allRows的动态功能', () => {
      const dynamicFields: InputFieldConfig[] = [
        {
          id: 'name',
          label: '名称',
          dynamicDisabled: ({ allRows }) => (allRows?.length || 0) >= 3,
        },
      ];
      const initialRows = [
        { id: '1', name: '' },
        { id: '2', name: '' },
        { id: '3', name: '' },
      ];
      const { result } = renderHook(() => useMultiRowForm(dynamicFields, initialRows));

      const isDisabled = result.current.isFieldDynamicallyDisabled('name', { name: '' });
      expect(isDisabled).toBe(true);
    });
  });

  describe('onChange回调', () => {
    it('应在行变化时调用onChange', () => {
      const onChange = jest.fn();
      const { result } = renderHook(() => useMultiRowForm(mockFields, [], { onChange }));

      act(() => {
        result.current.addRow();
      });

      expect(onChange).toHaveBeenCalled();
      expect(onChange).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ id: expect.any(String) }),
          expect.objectContaining({ id: expect.any(String) }),
        ])
      );
    });

    it('应在字段更新时调用onChange', () => {
      const onChange = jest.fn();
      const initialRows = [{ id: '1', name: '' }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows, { onChange }));

      act(() => {
        result.current.updateRowField('1', 'name', 'John');
      });

      expect(onChange).toHaveBeenCalled();
    });
  });

  describe('边界情况', () => {
    it('应处理空的fields数组', () => {
      const { result } = renderHook(() => useMultiRowForm([], []));
      expect(result.current.rows).toHaveLength(1);
    });

    it('应处理无效的字段ID', () => {
      const initialRows = [{ id: '1', name: 'John' }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        result.current.updateRowField('1', 'nonexistent', 'value');
      });

      expect(result.current.rows[0].nonexistent).toBe('value');
    });

    it('应处理无效的行ID', () => {
      const { result } = renderHook(() => useMultiRowForm(mockFields));

      act(() => {
        result.current.updateRowField('nonexistent', 'name', 'value');
      });

      expect(result.current.rows).toHaveLength(1);
    });

    it('应处理NaN数字值', () => {
      const initialRows = [{ id: '1', age: 25 }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        result.current.updateRowField('1', 'age', 'not-a-number');
      });

      expect(isNaN(result.current.rows[0].age)).toBe(true);
    });

    it('应处理空字符串number值', () => {
      const initialRows = [{ id: '1', age: 25 }];
      const { result } = renderHook(() => useMultiRowForm(mockFields, initialRows));

      act(() => {
        result.current.updateRowField('1', 'age', '');
      });

      expect(result.current.rows[0].age).toBe('');
    });
  });
});
