import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { MultiRowForm } from '../components/MultiRowForm';
import type { InputFieldConfig } from '../types';
import type { RowRecord } from '../types-multirow';

describe('MultiRowForm', () => {
  const mockFields: InputFieldConfig[] = [
    { id: 'name', label: '名称', required: true },
    { id: 'age', label: '年龄', type: 'number' },
    { id: 'enabled', label: '启用', type: 'boolean' },
  ];

  const mockResRecord = {
    options: { opt1: '选项1', opt2: '选项2' },
  };

  describe('基础渲染', () => {
    it('应渲染默认行', () => {
      render(<MultiRowForm fields={mockFields} />);
      expect(screen.getByText(/Row 1/i)).toBeInTheDocument();
    });

    it('应渲染initialRows', () => {
      const initialRows: RowRecord[] = [
        { id: '1', name: 'John', age: 30, enabled: true },
        { id: '2', name: 'Jane', age: 25, enabled: false },
      ];
      render(<MultiRowForm fields={mockFields} initialRows={initialRows} />);

      expect(screen.getByText(/Row 1/i)).toBeInTheDocument();
      expect(screen.getByText(/Row 2/i)).toBeInTheDocument();
    });

    it('应渲染所有字段', () => {
      render(<MultiRowForm fields={mockFields} />);
      expect(screen.getByLabelText('名称')).toBeInTheDocument();
      expect(screen.getByLabelText('年龄')).toBeInTheDocument();
      expect(screen.getByLabelText('启用')).toBeInTheDocument();
    });

    it('应渲染添加按钮', () => {
      render(<MultiRowForm fields={mockFields} />);
      expect(screen.getByText(/Add Row/i)).toBeInTheDocument();
    });

    it('应隐藏添加按钮当showAddButton为false', () => {
      render(<MultiRowForm fields={mockFields} behavior={{ showAddButton: false }} />);
      expect(screen.queryByText(/Add Row/i)).not.toBeInTheDocument();
    });

    it('应渲染确认按钮当提供onConfirm', () => {
      const onConfirm = vi.fn();
      render(<MultiRowForm fields={mockFields} onConfirm={onConfirm} />);
      expect(screen.getByText(/Confirm/i)).toBeInTheDocument();
    });

    it('应不渲染确认按钮当未提供onConfirm', () => {
      render(<MultiRowForm fields={mockFields} />);
      expect(screen.queryByText(/Confirm/i)).not.toBeInTheDocument();
    });
  });

  describe('添加和删除行', () => {
    it('应点击添加按钮添加新行', () => {
      render(<MultiRowForm fields={mockFields} />);
      const addButton = screen.getByText(/Add Row/i);

      fireEvent.click(addButton);
      expect(screen.getByText(/Row 1/i)).toBeInTheDocument();
      expect(screen.getByText(/Row 2/i)).toBeInTheDocument();
    });

    it('应遵守maxRows限制', () => {
      render(<MultiRowForm fields={mockFields} behavior={{ maxRows: 2 }} />);
      const addButton = screen.getByText(/Add Row/i);

      fireEvent.click(addButton);
      fireEvent.click(addButton);

      expect(screen.getAllByText(/Row \d+/i)).toHaveLength(2);
      expect(addButton).toBeDisabled();
    });

    it('应点击删除按钮删除行', () => {
      const initialRows: RowRecord[] = [
        { id: '1', name: 'John', age: 30, enabled: true },
        { id: '2', name: 'Jane', age: 25, enabled: false },
      ];
      render(<MultiRowForm fields={mockFields} initialRows={initialRows} />);

      const deleteButtons = screen.getAllByRole('button', { name: /remove row/i });
      fireEvent.click(deleteButtons[1]);

      expect(screen.queryByText(/Row 2/i)).not.toBeInTheDocument();
    });

    it('应遵守minRows限制', () => {
      render(<MultiRowForm fields={mockFields} behavior={{ minRows: 1 }} />);
      const deleteButtons = screen.getAllByRole('button', { name: /remove row/i });

      expect(deleteButtons[0]).toBeDisabled();
    });

    it('应使用自定义添加按钮文本', () => {
      render(<MultiRowForm fields={mockFields} behavior={{ addButtonText: '添加行' }} />);
      expect(screen.getByText('添加行')).toBeInTheDocument();
    });

    it('应使用自定义确认按钮文本', () => {
      render(
        <MultiRowForm
          fields={mockFields}
          onConfirm={() => {}}
          behavior={{ confirmButtonText: '提交' }}
        />
      );
      expect(screen.getByText('提交')).toBeInTheDocument();
    });
  });

  describe('字段编辑', () => {
    it('应更新文本字段值', () => {
      const initialRows: RowRecord[] = [{ id: '1', name: 'John', age: 30, enabled: true }];
      render(<MultiRowForm fields={mockFields} initialRows={initialRows} />);

      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      fireEvent.change(nameInput, { target: { value: 'Jane' } });

      expect(nameInput.value).toBe('Jane');
    });

    it('应更新数字字段值', () => {
      const initialRows: RowRecord[] = [{ id: '1', name: 'John', age: 30, enabled: true }];
      render(<MultiRowForm fields={mockFields} initialRows={initialRows} />);

      const ageInput = screen.getByLabelText('年龄') as HTMLInputElement;
      fireEvent.change(ageInput, { target: { value: '35' } });

      expect(ageInput.value).toBe('35');
    });

    it('应更新布尔字段值', () => {
      const initialRows: RowRecord[] = [{ id: '1', name: 'John', age: 30, enabled: false }];
      render(<MultiRowForm fields={mockFields} initialRows={initialRows} />);

      const enabledSelect = screen.getByLabelText('启用');
      fireEvent.mouseDown(enabledSelect);
      fireEvent.click(screen.getByText('True'));

      expect(enabledSelect).toHaveTextContent('True');
    });
  });

  describe('验证', () => {
    it('应显示必填字段错误', async () => {
      render(<MultiRowForm fields={mockFields} />);

      const nameInput = screen.getByLabelText('名称');
      fireEvent.blur(nameInput);

      await waitFor(() => {
        expect(screen.getByText(/This field is required/i)).toBeInTheDocument();
      });
    });

    it('应通过验证并调用onConfirm', async () => {
      const onConfirm = vi.fn();
      const initialRows: RowRecord[] = [{ id: '1', name: 'John', age: 30, enabled: true }];
      render(<MultiRowForm fields={mockFields} initialRows={initialRows} onConfirm={onConfirm} />);

      const confirmButton = screen.getByText(/Confirm/i);
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(onConfirm).toHaveBeenCalled();
      });
    });

    it('应验证失败不调用onConfirm', async () => {
      const onConfirm = vi.fn();
      const initialRows: RowRecord[] = [{ id: '1', name: '', age: 30, enabled: true }];
      render(<MultiRowForm fields={mockFields} initialRows={initialRows} onConfirm={onConfirm} />);

      const confirmButton = screen.getByText(/Confirm/i);
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(onConfirm).not.toHaveBeenCalled();
      });
    });

    it('应使用自定义validateRow验证', async () => {
      const validateRow = vi
        .fn<(row: RowRecord) => Record<string, string>>()
        .mockImplementation(row => {
          const errors: Record<string, string> = {};
          if (row.age && row.age < 18) {
            errors.age = '年龄必须大于18岁';
          }
          return errors;
        });

      const initialRows: RowRecord[] = [{ id: '1', name: 'John', age: 10, enabled: true }];
      render(
        <MultiRowForm fields={mockFields} initialRows={initialRows} validateRow={validateRow} />
      );

      const confirmButton = screen.getByText(/Confirm/i);
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(screen.getByText('年龄必须大于18岁')).toBeInTheDocument();
      });
    });
  });

  describe('重复检测', () => {
    it('应显示重复警告', async () => {
      const initialRows: RowRecord[] = [
        { id: '1', name: 'John', age: 30, enabled: true },
        { id: '2', name: 'John', age: 30, enabled: true },
      ];
      const duplicateConfig = {
        keys: ['name', 'age'],
        message: '检测到重复数据',
      };

      render(
        <MultiRowForm
          fields={mockFields}
          initialRows={initialRows}
          duplicateConfig={duplicateConfig}
        />
      );

      await waitFor(() => {
        expect(screen.getByText('检测到重复数据')).toBeInTheDocument();
      });
    });

    it('应标记重复行', async () => {
      const initialRows: RowRecord[] = [
        { id: '1', name: 'John', age: 30, enabled: true },
        { id: '2', name: 'John', age: 30, enabled: true },
      ];
      const duplicateConfig = { keys: ['name', 'age'] };

      render(
        <MultiRowForm
          fields={mockFields}
          initialRows={initialRows}
          duplicateConfig={duplicateConfig}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/\(Duplicate\)/i)).toBeInTheDocument();
      });
    });

    it('应使用默认重复消息', async () => {
      const initialRows: RowRecord[] = [
        { id: '1', name: 'John', age: 30, enabled: true },
        { id: '2', name: 'John', age: 30, enabled: true },
      ];
      const duplicateConfig = { keys: ['name', 'age'] };

      render(
        <MultiRowForm
          fields={mockFields}
          initialRows={initialRows}
          duplicateConfig={duplicateConfig}
        />
      );

      await waitFor(() => {
        expect(screen.getByText(/Duplicate rows detected/i)).toBeInTheDocument();
      });
    });
  });

  describe('输出配置', () => {
    it('应排除指定字段', async () => {
      const onConfirm = vi.fn();
      const initialRows: RowRecord[] = [{ id: '1', name: 'John', age: 30, enabled: true }];
      const outputConfig = {
        excludeFields: ['enabled'],
      };

      render(
        <MultiRowForm
          fields={mockFields}
          initialRows={initialRows}
          onConfirm={onConfirm}
          outputConfig={outputConfig}
        />
      );

      const confirmButton = screen.getByText(/Confirm/i);
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(onConfirm).toHaveBeenCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              name: 'John',
              age: 30,
            }),
          ])
        );
        const calledData = onConfirm.mock.calls[0][0][0];
        expect(calledData.enabled).toBeUndefined();
      });
    });

    it('应重命名字段', async () => {
      const onConfirm = vi.fn();
      const initialRows: RowRecord[] = [{ id: '1', name: 'John', age: 30, enabled: true }];
      const outputConfig = {
        renameFields: { name: 'fullName', age: 'userAge' },
      };

      render(
        <MultiRowForm
          fields={mockFields}
          initialRows={initialRows}
          onConfirm={onConfirm}
          outputConfig={outputConfig}
        />
      );

      const confirmButton = screen.getByText(/Confirm/i);
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(onConfirm).toHaveBeenCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              fullName: 'John',
              userAge: 30,
            }),
          ])
        );
      });
    });

    it('应使用自定义transform函数', async () => {
      const onConfirm = vi.fn();
      const initialRows: RowRecord[] = [{ id: '1', name: 'John', age: 30, enabled: true }];
      const outputConfig = {
        transform: (rows: RowRecord[]) =>
          rows.map(row => ({
            ...row,
            name: row.name.toUpperCase(),
          })),
      };

      render(
        <MultiRowForm
          fields={mockFields}
          initialRows={initialRows}
          onConfirm={onConfirm}
          outputConfig={outputConfig}
        />
      );

      const confirmButton = screen.getByText(/Confirm/i);
      fireEvent.click(confirmButton);

      await waitFor(() => {
        expect(onConfirm).toHaveBeenCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              name: 'JOHN',
            }),
          ])
        );
      });
    });
  });

  describe('动态功能', () => {
    it('应支持动态禁用字段', async () => {
      const dynamicFields: InputFieldConfig[] = [
        { id: 'enabled', label: '启用', type: 'boolean' },
        {
          id: 'config',
          label: '配置',
          dynamicDisabled: ({ formValues }) => !formValues.enabled,
        },
      ];
      const initialRows: RowRecord[] = [{ id: '1', enabled: false, config: '' }];
      render(<MultiRowForm fields={dynamicFields} initialRows={initialRows} />);

      const configInput = screen.getByLabelText('配置') as HTMLInputElement;
      expect(configInput.disabled).toBe(true);

      const enabledSelect = screen.getByLabelText('启用');
      fireEvent.mouseDown(enabledSelect);
      fireEvent.click(screen.getByText('True'));

      await waitFor(() => {
        expect(configInput.disabled).toBe(false);
      });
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
      const initialRows: RowRecord[] = [{ id: '1', count: 15, info: '' }];
      render(<MultiRowForm fields={dynamicFields} initialRows={initialRows} />);

      expect(screen.getByText('超过限制')).toBeInTheDocument();
    });
  });

  describe('Select字段', () => {
    it('应渲染静态Select选项', () => {
      const selectFields: InputFieldConfig[] = [
        {
          id: 'option',
          label: '选项',
          inputType: 'select',
          resKey: 'options',
        },
      ];
      const initialRows: RowRecord[] = [{ id: '1', option: '' }];

      render(
        <MultiRowForm fields={selectFields} initialRows={initialRows} resRecord={mockResRecord} />
      );

      const select = screen.getByLabelText('选项');
      fireEvent.mouseDown(select);

      expect(screen.getByText('opt1 (选项1)')).toBeInTheDocument();
      expect(screen.getByText('opt2 (选项2)')).toBeInTheDocument();
    });

    it('应初始化Select默认值', () => {
      const selectFields: InputFieldConfig[] = [
        {
          id: 'option',
          label: '选项',
          inputType: 'select',
          resKey: 'options',
          defaultValue: 'opt1',
        },
      ];

      render(<MultiRowForm fields={selectFields} resRecord={mockResRecord} />);

      const select = screen.getByLabelText('选项');
      expect(select).toHaveTextContent('opt1 (选项1)');
    });
  });

  describe('onChange回调', () => {
    it('应在行变化时调用onChange', async () => {
      const onChange = vi.fn();
      render(<MultiRowForm fields={mockFields} onChange={onChange} />);

      const addButton = screen.getByText(/Add Row/i);
      fireEvent.click(addButton);

      await waitFor(() => {
        expect(onChange).toHaveBeenCalled();
      });
    });

    it('应在字段更新时调用onChange', async () => {
      const onChange = vi.fn();
      const initialRows: RowRecord[] = [{ id: '1', name: 'John', age: 30, enabled: true }];
      render(<MultiRowForm fields={mockFields} initialRows={initialRows} onChange={onChange} />);

      const nameInput = screen.getByLabelText('名称');
      fireEvent.change(nameInput, { target: { value: 'Jane' } });

      await waitFor(() => {
        expect(onChange).toHaveBeenCalled();
      });
    });
  });

  describe('边界情况', () => {
    it('应处理空的fields数组', () => {
      render(<MultiRowForm fields={[]} />);
      expect(screen.getByText(/Row 1/i)).toBeInTheDocument();
    });

    it('应处理空initialRows', () => {
      render(<MultiRowForm fields={mockFields} initialRows={[]} />);
      expect(screen.getByText(/Row 1/i)).toBeInTheDocument();
    });

    it('应处理undefined initialRows', () => {
      render(<MultiRowForm fields={mockFields} initialRows={undefined} />);
      expect(screen.getByText(/Row 1/i)).toBeInTheDocument();
    });

    it('应使用defaultRow初始化新行', () => {
      const defaultRow = { name: '默认名称', age: 18, enabled: false };
      render(<MultiRowForm fields={mockFields} defaultRow={defaultRow} />);

      const nameInput = screen.getByLabelText('名称') as HTMLInputElement;
      expect(nameInput.value).toBe('默认名称');
    });
  });
});
