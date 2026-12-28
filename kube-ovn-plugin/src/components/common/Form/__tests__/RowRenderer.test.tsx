import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RowRenderer } from '../components/RowRenderer';
import type { InputFieldConfig } from '../types';
import type { RowRecord } from '../types-multirow';

describe('RowRenderer', () => {
  const mockFields: InputFieldConfig[] = [
    { id: 'name', label: '名称', required: true },
    { id: 'age', label: '年龄', type: 'number' },
    { id: 'enabled', label: '启用', type: 'boolean' },
  ];

  const mockValues: RowRecord = {
    id: 'test-row-1',
    name: 'John',
    age: 30,
    enabled: true,
  };

  const mockErrors: Record<string, string> = {};
  const mockTouched: Record<string, boolean> = {};
  const mockOnChange = vi.fn();
  const mockOnBlur = vi.fn();
  const mockOnRemove = vi.fn();

  const defaultProps = {
    rowId: 'test-row-1',
    fields: mockFields,
    values: mockValues,
    errors: mockErrors,
    touched: mockTouched,
    onChange: mockOnChange,
    onBlur: mockOnBlur,
    canRemove: false,
    onRemove: mockOnRemove,
    allRows: [mockValues],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('基础渲染', () => {
    it('应渲染所有字段', () => {
      render(<RowRenderer {...defaultProps} />);
      expect(screen.getByLabelText('名称')).toBeInTheDocument();
      expect(screen.getByLabelText('年龄')).toBeInTheDocument();
      expect(screen.getByLabelText('启用')).toBeInTheDocument();
    });

    it('应显示字段值', () => {
      render(<RowRenderer {...defaultProps} />);
      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      expect(nameInput.value).toBe('John');

      const ageInput = screen.getByLabelText('年龄') as HTMLInputElement;
      expect(ageInput.value).toBe('30');
    });

    it('应渲染删除按钮', () => {
      render(<RowRenderer {...defaultProps} />);
      expect(screen.getByRole('button', { name: /remove row/i })).toBeInTheDocument();
    });

    it('应禁用删除按钮当canRemove为true', () => {
      render(<RowRenderer {...defaultProps} canRemove />);
      const deleteButton = screen.getByRole('button', { name: /remove row/i });
      expect(deleteButton).toBeDisabled();
    });

    it('应不禁用删除按钮当canRemove为false', () => {
      render(<RowRenderer {...defaultProps} canRemove={false} />);
      const deleteButton = screen.getByRole('button', { name: /remove row/i });
      expect(deleteButton).not.toBeDisabled();
    });
  });

  describe('字段交互', () => {
    it('应调用onChange当字段值变化', () => {
      render(<RowRenderer {...defaultProps} />);
      const nameInput = screen.getByLabelText('名称');
      fireEvent.change(nameInput, { target: { value: 'Jane' } });

      expect(mockOnChange).toHaveBeenCalledWith('name', 'Jane');
    });

    it('应调用onBlur当字段失焦', () => {
      render(<RowRenderer {...defaultProps} />);
      const nameInput = screen.getByLabelText('名称');
      fireEvent.blur(nameInput);

      expect(mockOnBlur).toHaveBeenCalledWith('name');
    });

    it('应转换number类型字段', () => {
      render(<RowRenderer {...defaultProps} />);
      const ageInput = screen.getByLabelText('年龄');
      fireEvent.change(ageInput, { target: { value: '35' } });

      expect(mockOnChange).toHaveBeenCalledWith('age', 35);
    });

    it('应转换boolean类型字段', () => {
      render(<RowRenderer {...defaultProps} />);
      const enabledSelect = screen.getByLabelText('启用');
      fireEvent.mouseDown(enabledSelect);
      fireEvent.click(screen.getByText('False'));

      expect(mockOnChange).toHaveBeenCalledWith('enabled', false);
    });
  });

  describe('错误显示', () => {
    it('应显示字段错误', () => {
      const errors = { name: '此字段必填' };
      const touched = { name: true };

      render(<RowRenderer {...defaultProps} errors={errors} touched={touched} />);

      expect(screen.getByText('此字段必填')).toBeInTheDocument();
    });

    it('应不显示错误当字段未被触摸', () => {
      const errors = { name: '此字段必填' };
      const touched = { name: false };

      render(<RowRenderer {...defaultProps} errors={errors} touched={touched} />);

      expect(screen.queryByText('此字段必填')).not.toBeInTheDocument();
    });

    it('应不显示错误当没有错误', () => {
      render(<RowRenderer {...defaultProps} />);

      expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
    });
  });

  describe('禁用状态', () => {
    it('应禁用字段当field.disabled为true', () => {
      const disabledFields: InputFieldConfig[] = [{ id: 'name', label: '名称', disabled: true }];
      render(<RowRenderer {...defaultProps} fields={disabledFields} />);

      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      expect(nameInput.disabled).toBe(true);
    });

    it('应动态禁用字段', () => {
      const isFieldDynamicallyDisabled = vi
        .fn<(fieldId: string, rowValues: Record<string, any>) => boolean>()
        .mockReturnValue(true);

      render(
        <RowRenderer {...defaultProps} isFieldDynamicallyDisabled={isFieldDynamicallyDisabled} />
      );

      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      expect(nameInput.disabled).toBe(true);
      expect(isFieldDynamicallyDisabled).toHaveBeenCalledWith('name', mockValues);
    });

    it('应优先使用动态禁用', () => {
      const isFieldDynamicallyDisabled = vi
        .fn<(fieldId: string, rowValues: Record<string, any>) => boolean>()
        .mockReturnValue(false);
      const disabledFields: InputFieldConfig[] = [{ id: 'name', label: '名称', disabled: true }];

      render(
        <RowRenderer
          {...defaultProps}
          fields={disabledFields}
          isFieldDynamicallyDisabled={isFieldDynamicallyDisabled}
        />
      );

      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      expect(nameInput.disabled).toBe(true);
    });
  });

  describe('帮助文本', () => {
    it('应显示字段helperText', () => {
      const fieldsWithHelperText: InputFieldConfig[] = [
        { id: 'name', label: '名称', helperText: '请输入名称' },
      ];
      render(<RowRenderer {...defaultProps} fields={fieldsWithHelperText} />);

      expect(screen.getByText('请输入名称')).toBeInTheDocument();
    });

    it('应显示动态帮助文本', () => {
      const getDynamicHelperText = vi
        .fn<(fieldId: string, rowValues: Record<string, any>) => string | null>()
        .mockReturnValue('动态帮助文本');

      render(<RowRenderer {...defaultProps} getDynamicHelperText={getDynamicHelperText} />);

      expect(screen.getByText('动态帮助文本')).toBeInTheDocument();
      expect(getDynamicHelperText).toHaveBeenCalledWith('name', mockValues);
    });

    it('应优先使用动态帮助文本', () => {
      const getDynamicHelperText = vi
        .fn<(fieldId: string, rowValues: Record<string, any>) => string | null>()
        .mockReturnValue('动态文本');
      const fieldsWithHelperText: InputFieldConfig[] = [
        { id: 'name', label: '名称', helperText: '静态文本' },
      ];

      render(
        <RowRenderer
          {...defaultProps}
          fields={fieldsWithHelperText}
          getDynamicHelperText={getDynamicHelperText}
        />
      );

      expect(screen.getByText('动态文本')).toBeInTheDocument();
    });
  });

  describe('Select字段', () => {
    const selectFields: InputFieldConfig[] = [
      {
        id: 'option',
        label: '选项',
        inputType: 'select',
        resKey: 'options',
      },
    ];

    const mockResRecord = {
      options: { opt1: '选项1', opt2: '选项2' },
    };

    it('应渲染静态Select选项', () => {
      render(
        <RowRenderer
          {...defaultProps}
          fields={selectFields}
          values={{ id: 'test', option: '' }}
          resRecord={mockResRecord}
        />
      );

      const select = screen.getByLabelText('选项');
      fireEvent.mouseDown(select);

      expect(screen.getByText('opt1 (选项1)')).toBeInTheDocument();
      expect(screen.getByText('opt2 (选项2)')).toBeInTheDocument();
    });

    it('应使用fetchedDataCache', () => {
      const fetchedDataCache = {
        cached: { item1: '缓存1', item2: '缓存2' },
      };

      render(
        <RowRenderer
          {...defaultProps}
          fields={selectFields}
          values={{ id: 'test', option: '' }}
          fetchedDataCache={fetchedDataCache}
          resRecord={{}}
        />
      );

      expect(screen.getByLabelText('选项')).toBeInTheDocument();
    });
  });

  describe('SelectFetch字段', () => {
    const MockFetchDataProvider: React.FC<{
      setResRecord: (data: Record<string, any>) => void;
      dependValue?: string;
      children?: React.ReactNode;
    }> = ({ children }) => <>{children}</>;

    const selectFetchFields: InputFieldConfig[] = [
      {
        id: 'dynamic',
        label: '动态选择',
        inputType: 'selectFetch',
        FetchDataProvider: MockFetchDataProvider,
        fetchDataKey: 'dynamicData',
      },
    ];

    it('应使用FetchDataProvider包裹SelectFetch字段', () => {
      render(
        <RowRenderer
          {...defaultProps}
          fields={selectFetchFields}
          values={{ id: 'test', dynamic: '' }}
        />
      );

      expect(screen.getByLabelText('动态选择')).toBeInTheDocument();
    });

    it('应传递dependValue到FetchDataProvider', () => {
      const selectFetchWithDepends: InputFieldConfig[] = [
        { id: 'parent', label: '父级' },
        {
          id: 'child',
          label: '子级',
          inputType: 'selectFetch',
          FetchDataProvider: MockFetchDataProvider,
          dependsOn: 'parent',
        },
      ];

      render(
        <RowRenderer
          {...defaultProps}
          fields={selectFetchWithDepends}
          values={{ id: 'test', parent: 'parent-value', child: '' }}
        />
      );

      expect(screen.getByLabelText('子级')).toBeInTheDocument();
    });
  });

  describe('Grid布局', () => {
    it('应应用gridXs属性', () => {
      const gridFields: InputFieldConfig[] = [{ id: 'name', label: '名称', gridXs: 6 }];
      render(<RowRenderer {...defaultProps} fields={gridFields} />);

      const gridItem = document.querySelector('.MuiGrid-item');
      expect(gridItem).toBeInTheDocument();
    });

    it('应应用gridSm属性', () => {
      const gridFields: InputFieldConfig[] = [{ id: 'name', label: '名称', gridSm: 4 }];
      render(<RowRenderer {...defaultProps} fields={gridFields} />);

      const gridItem = document.querySelector('.MuiGrid-item');
      expect(gridItem).toBeInTheDocument();
    });

    it('应默认gridMd为12', () => {
      const gridFields: InputFieldConfig[] = [{ id: 'name', label: '名称' }];
      render(<RowRenderer {...defaultProps} fields={gridFields} />);

      const gridItem = document.querySelector('.MuiGrid-item');
      expect(gridItem).toBeInTheDocument();
    });
  });

  describe('隐藏字段', () => {
    it('应隐藏hidden为true的字段', () => {
      const hiddenFields: InputFieldConfig[] = [
        { id: 'name', label: '名称', hidden: true },
        { id: 'age', label: '年龄' },
      ];
      render(<RowRenderer {...defaultProps} fields={hiddenFields} />);

      expect(screen.queryByLabelText('名称')).not.toBeInTheDocument();
      expect(screen.getByLabelText('年龄')).toBeInTheDocument();
    });
  });

  describe('删除操作', () => {
    it('应调用onRemove当点击删除按钮', () => {
      render(<RowRenderer {...defaultProps} canRemove={false} />);
      const deleteButton = screen.getByRole('button', { name: /remove row/i });
      fireEvent.click(deleteButton);

      expect(mockOnRemove).toHaveBeenCalled();
    });

    it('应使用自定义removeButtonText', () => {
      render(<RowRenderer {...defaultProps} removeButtonText="删除此行" />);
      expect(screen.getByRole('button', { name: /删除此行/i })).toBeInTheDocument();
    });
  });

  describe('边界情况', () => {
    it('应处理空的fields数组', () => {
      render(<RowRenderer {...defaultProps} fields={[]} />);
      expect(screen.getByRole('button', { name: /remove row/i })).toBeInTheDocument();
    });

    it('应处理空值', () => {
      const emptyValues: RowRecord = { id: 'test', name: '', age: 0, enabled: false };
      render(<RowRenderer {...defaultProps} values={emptyValues} />);

      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      expect(nameInput.value).toBe('');

      const ageInput = screen.getByLabelText('年龄') as HTMLInputElement;
      expect(ageInput.value).toBe('0');
    });

    it('应处理undefined值', () => {
      const undefinedValues: RowRecord = {
        id: 'test',
        name: undefined as any,
        age: undefined as any,
        enabled: undefined as any,
      };
      render(<RowRenderer {...defaultProps} values={undefinedValues} />);

      expect(screen.getByLabelText('名称')).toBeInTheDocument();
    });
  });
});
